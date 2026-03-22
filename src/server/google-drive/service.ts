import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { generateId } from '@/server/auth';
import { googleDriveConnections } from '@/server/db/schema';

const DRIVE_SCOPE = [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/drive.file',
].join(' ');

const DRIVE_FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const GOOGLE_DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3';
const GOOGLE_DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

type TokenPayload = {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
    scope?: string;
    token_type?: string;
};

type UserInfoPayload = {
    sub: string;
    email?: string;
};

type GoogleDriveConnectionRow = typeof googleDriveConnections.$inferSelect;

type AuthorizedDriveConnection = {
    row: GoogleDriveConnectionRow;
    accessToken: string;
    refreshToken: string;
};

export type GoogleDriveFolder = {
    id: string;
    name: string;
    parentId: string | null;
    webViewLink: string | null;
};

export type GoogleDriveUploadedAsset = {
    mediaRef: string;
    driveFileId: string;
    driveFolderId: string | null;
    name: string;
    type: string;
    size: number;
    webViewLink: string | null;
    webContentLink: string | null;
};

function getRequiredEnv(name: string): string {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`${name} is required.`);
    }
    return value;
}

function getAppBaseUrl(): string {
    return getRequiredEnv('NEXT_PUBLIC_APP_URL').replace(/\/+$/, '');
}

function getGoogleDriveRedirectUri(): string {
    return `${getAppBaseUrl()}/api/google-drive/oauth/callback`;
}

function getGoogleDriveClientConfig() {
    return {
        clientId: getRequiredEnv('GOOGLE_DRIVE_CLIENT_ID'),
        clientSecret: getRequiredEnv('GOOGLE_DRIVE_CLIENT_SECRET'),
        redirectUri: getGoogleDriveRedirectUri(),
    };
}

function getDriveAppFolderName(): string {
    return process.env.GOOGLE_DRIVE_APP_FOLDER_NAME?.trim() || 'SocialUpp Campaign Assets';
}

function decodeEncryptionKey(raw: string): Buffer | null {
    const asBase64 = Buffer.from(raw, 'base64');
    if (asBase64.length === 32) {
        return asBase64;
    }

    const asHex = Buffer.from(raw, 'hex');
    if (asHex.length === 32) {
        return asHex;
    }

    const asUtf8 = Buffer.from(raw, 'utf8');
    if (asUtf8.length === 32) {
        return asUtf8;
    }

    return null;
}

function getEncryptionKey(): Buffer {
    const raw = process.env.GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY?.trim();
    if (raw) {
        const decoded = decodeEncryptionKey(raw);
        if (!decoded) {
            throw new Error('GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes.');
        }
        return decoded;
    }

    const fallbackSecret = process.env.CLERK_SECRET_KEY?.trim();
    if (fallbackSecret) {
        return createHash('sha256').update(fallbackSecret, 'utf8').digest();
    }

    throw new Error(
        'Set GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY or CLERK_SECRET_KEY before using Google Drive uploads.',
    );
}

function encryptSecret(value: string): string {
    const key = getEncryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();

    return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decryptSecret(payload: string): string {
    const key = getEncryptionKey();
    const buffer = Buffer.from(payload, 'base64');
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);

    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);

    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}

function serializeState(input: { nonce: string; returnTo: string }): string {
    return Buffer.from(JSON.stringify(input), 'utf8').toString('base64url');
}

export function deserializeState(state: string): { nonce: string; returnTo: string } {
    const parsed = JSON.parse(Buffer.from(state, 'base64url').toString('utf8')) as {
        nonce?: string;
        returnTo?: string;
    };

    if (!parsed.nonce || !parsed.returnTo) {
        throw new Error('Invalid Google Drive OAuth state.');
    }

    return {
        nonce: parsed.nonce,
        returnTo: parsed.returnTo,
    };
}

export function createGoogleDriveOauthState(returnTo: string) {
    const nonce = randomBytes(18).toString('base64url');
    return {
        nonce,
        state: serializeState({
            nonce,
            returnTo,
        }),
    };
}

export function buildGoogleDriveAuthorizationUrl(input: { state: string }) {
    const config = getGoogleDriveClientConfig();
    const url = new URL(GOOGLE_AUTH_URL);

    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('redirect_uri', config.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', DRIVE_SCOPE);
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    url.searchParams.set('include_granted_scopes', 'true');
    url.searchParams.set('state', input.state);

    return url.toString();
}

async function exchangeGoogleCode(code: string): Promise<TokenPayload> {
    const config = getGoogleDriveClientConfig();
    const response = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            code,
            client_id: config.clientId,
            client_secret: config.clientSecret,
            redirect_uri: config.redirectUri,
            grant_type: 'authorization_code',
        }),
    });

    const payload = await response.json() as TokenPayload & { error?: string; error_description?: string };
    if (!response.ok || !payload.access_token) {
        throw new Error(payload.error_description || payload.error || 'Failed to exchange Google Drive authorization code.');
    }

    return payload;
}

async function refreshGoogleTokens(refreshToken: string): Promise<TokenPayload> {
    const config = getGoogleDriveClientConfig();
    const response = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            refresh_token: refreshToken,
            grant_type: 'refresh_token',
        }),
    });

    const payload = await response.json() as TokenPayload & { error?: string; error_description?: string };
    if (!response.ok || !payload.access_token) {
        throw new Error(payload.error_description || payload.error || 'Failed to refresh Google Drive access token.');
    }

    return payload;
}

async function fetchGoogleUserInfo(accessToken: string): Promise<UserInfoPayload> {
    const response = await fetch(GOOGLE_USERINFO_URL, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
    });

    const payload = await response.json() as UserInfoPayload & { error?: string };
    if (!response.ok || !payload.sub) {
        throw new Error(payload.error || 'Failed to fetch Google account profile.');
    }

    return payload;
}

function getTokenExpiryDate(expiresInSeconds: number): Date {
    return new Date(Date.now() + expiresInSeconds * 1000);
}

function isTokenExpiringSoon(expiresAt: Date | null | undefined): boolean {
    if (!expiresAt) {
        return true;
    }

    return expiresAt.getTime() <= Date.now() + 60_000;
}

async function storeGoogleDriveConnection(input: {
    userId: string;
    googleUserId: string;
    googleEmail?: string;
    accessToken: string;
    refreshToken: string;
    scope: string;
    tokenType: string;
    expiresAt: Date;
}) {
    const existing = await db.query.googleDriveConnections.findFirst({
        where: eq(googleDriveConnections.userId, input.userId),
    });

    const values = {
        userId: input.userId,
        googleUserId: input.googleUserId,
        googleEmail: input.googleEmail ?? null,
        encryptedAccessToken: encryptSecret(input.accessToken),
        encryptedRefreshToken: encryptSecret(input.refreshToken),
        scope: input.scope,
        tokenType: input.tokenType,
        expiresAt: input.expiresAt,
        updatedAt: new Date(),
    };

    if (existing) {
        await db
            .update(googleDriveConnections)
            .set(values)
            .where(eq(googleDriveConnections.id, existing.id));

        return existing.id;
    }

    const id = generateId('gdc');
    await db.insert(googleDriveConnections).values({
        id,
        createdAt: new Date(),
        appFolderName: getDriveAppFolderName(),
        ...values,
    });

    return id;
}

async function getAuthorizedConnection(userId: string): Promise<AuthorizedDriveConnection> {
    const row = await db.query.googleDriveConnections.findFirst({
        where: eq(googleDriveConnections.userId, userId),
    });

    if (!row) {
        throw new Error('Google Drive is not connected for this account.');
    }

    let accessToken = decryptSecret(row.encryptedAccessToken);
    const refreshToken = decryptSecret(row.encryptedRefreshToken);

    if (!isTokenExpiringSoon(row.expiresAt)) {
        return {
            row,
            accessToken,
            refreshToken,
        };
    }

    const refreshed = await refreshGoogleTokens(refreshToken);
    const refreshedAccessToken = refreshed.access_token;
    const refreshedRefreshToken = refreshed.refresh_token ?? refreshToken;
    const refreshedExpiresAt = getTokenExpiryDate(refreshed.expires_in);

    await db
        .update(googleDriveConnections)
        .set({
            encryptedAccessToken: encryptSecret(refreshedAccessToken),
            encryptedRefreshToken: encryptSecret(refreshedRefreshToken),
            scope: refreshed.scope ?? row.scope,
            tokenType: refreshed.token_type ?? row.tokenType,
            expiresAt: refreshedExpiresAt,
            updatedAt: new Date(),
        })
        .where(eq(googleDriveConnections.id, row.id));

    accessToken = refreshedAccessToken;

    return {
        row: {
            ...row,
            encryptedAccessToken: encryptSecret(refreshedAccessToken),
            encryptedRefreshToken: encryptSecret(refreshedRefreshToken),
            scope: refreshed.scope ?? row.scope,
            tokenType: refreshed.token_type ?? row.tokenType,
            expiresAt: refreshedExpiresAt,
            updatedAt: new Date(),
        },
        accessToken,
        refreshToken: refreshedRefreshToken,
    };
}

type DriveRequestOptions = {
    method?: 'GET' | 'POST' | 'PATCH';
    query?: Record<string, string | number | undefined>;
    headers?: Record<string, string>;
    body?: BodyInit;
};

async function driveFetch<T>(
    input: AuthorizedDriveConnection,
    path: string,
    options: DriveRequestOptions = {},
): Promise<T> {
    const url = new URL(`${GOOGLE_DRIVE_API_BASE_URL}${path}`);
    for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value === undefined) continue;
        url.searchParams.set(key, String(value));
    }

    const response = await fetch(url, {
        method: options.method ?? 'GET',
        headers: {
            Authorization: `Bearer ${input.accessToken}`,
            ...options.headers,
        },
        body: options.body,
        cache: 'no-store',
    });

    const payload = await response.json() as T & {
        error?: {
            message?: string;
        };
    };

    if (!response.ok) {
        throw new Error(payload.error?.message || 'Google Drive request failed.');
    }

    return payload;
}

function escapeDriveQueryValue(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function upsertAppFolderMetadata(input: {
    connectionId: string;
    folderId: string;
    folderName: string;
}) {
    await db
        .update(googleDriveConnections)
        .set({
            appFolderId: input.folderId,
            appFolderName: input.folderName,
            updatedAt: new Date(),
        })
        .where(eq(googleDriveConnections.id, input.connectionId));
}

export async function completeGoogleDriveOAuth(input: { userId: string; code: string }) {
    const tokenPayload = await exchangeGoogleCode(input.code);
    if (!tokenPayload.refresh_token) {
        throw new Error('Google Drive did not return a refresh token. Reconnect and grant consent again.');
    }

    const userInfo = await fetchGoogleUserInfo(tokenPayload.access_token);

    await storeGoogleDriveConnection({
        userId: input.userId,
        googleUserId: userInfo.sub,
        googleEmail: userInfo.email,
        accessToken: tokenPayload.access_token,
        refreshToken: tokenPayload.refresh_token,
        scope: tokenPayload.scope ?? DRIVE_SCOPE,
        tokenType: tokenPayload.token_type ?? 'Bearer',
        expiresAt: getTokenExpiryDate(tokenPayload.expires_in),
    });

    const folder = await ensureGoogleDriveAppFolder(input.userId);
    return {
        googleEmail: userInfo.email ?? null,
        appFolder: folder,
    };
}

export async function getGoogleDriveConnectionStatus(userId: string) {
    const row = await db.query.googleDriveConnections.findFirst({
        where: eq(googleDriveConnections.userId, userId),
    });

    if (!row) {
        return {
            connected: false as const,
            accountEmail: null,
            folders: [] as GoogleDriveFolder[],
            appFolder: null as GoogleDriveFolder | null,
        };
    }

    const appFolder = await ensureGoogleDriveAppFolder(userId);
    const folders = await listGoogleDriveFolders(userId);

    return {
        connected: true as const,
        accountEmail: row.googleEmail ?? null,
        folders,
        appFolder,
    };
}

export async function ensureGoogleDriveAppFolder(userId: string): Promise<GoogleDriveFolder> {
    const connection = await getAuthorizedConnection(userId);
    const folderName = connection.row.appFolderName || getDriveAppFolderName();

    if (connection.row.appFolderId) {
        return {
            id: connection.row.appFolderId,
            name: folderName,
            parentId: null,
            webViewLink: null,
        };
    }

    const existing = await driveFetch<{
        files?: Array<{ id: string; name: string; webViewLink?: string; parents?: string[] }>;
    }>(connection, '/files', {
        query: {
            q: `mimeType = '${DRIVE_FOLDER_MIME_TYPE}' and name = '${escapeDriveQueryValue(folderName)}' and trashed = false`,
            fields: 'files(id,name,webViewLink,parents)',
            pageSize: 1,
        },
    });

    const matched = existing.files?.[0];
    if (matched?.id) {
        await upsertAppFolderMetadata({
            connectionId: connection.row.id,
            folderId: matched.id,
            folderName: matched.name,
        });

        return {
            id: matched.id,
            name: matched.name,
            parentId: matched.parents?.[0] ?? null,
            webViewLink: matched.webViewLink ?? null,
        };
    }

    const created = await driveFetch<{
        id: string;
        name: string;
        webViewLink?: string;
        parents?: string[];
    }>(connection, '/files', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        query: {
            fields: 'id,name,webViewLink,parents',
        },
        body: JSON.stringify({
            name: folderName,
            mimeType: DRIVE_FOLDER_MIME_TYPE,
        }),
    });

    await upsertAppFolderMetadata({
        connectionId: connection.row.id,
        folderId: created.id,
        folderName: created.name,
    });

    return {
        id: created.id,
        name: created.name,
        parentId: created.parents?.[0] ?? null,
        webViewLink: created.webViewLink ?? null,
    };
}

export async function listGoogleDriveFolders(userId: string): Promise<GoogleDriveFolder[]> {
    const connection = await getAuthorizedConnection(userId);
    const appFolder = await ensureGoogleDriveAppFolder(userId);

    const payload = await driveFetch<{
        files?: Array<{
            id: string;
            name: string;
            webViewLink?: string;
            parents?: string[];
        }>;
    }>(connection, '/files', {
        query: {
            q: `'${appFolder.id}' in parents and mimeType = '${DRIVE_FOLDER_MIME_TYPE}' and trashed = false`,
            fields: 'files(id,name,webViewLink,parents)',
            orderBy: 'createdTime desc',
            pageSize: 100,
        },
    });

    return [
        appFolder,
        ...(payload.files ?? []).map((folder) => ({
            id: folder.id,
            name: folder.name,
            parentId: folder.parents?.[0] ?? null,
            webViewLink: folder.webViewLink ?? null,
        })),
    ];
}

export async function createGoogleDriveFolder(input: {
    userId: string;
    name: string;
    parentId?: string;
}): Promise<GoogleDriveFolder> {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
        throw new Error('Folder name is required.');
    }

    const connection = await getAuthorizedConnection(input.userId);
    const appFolder = await ensureGoogleDriveAppFolder(input.userId);
    const parentId = input.parentId || appFolder.id;

    const created = await driveFetch<{
        id: string;
        name: string;
        webViewLink?: string;
        parents?: string[];
    }>(connection, '/files', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        query: {
            fields: 'id,name,webViewLink,parents',
        },
        body: JSON.stringify({
            name: trimmedName,
            mimeType: DRIVE_FOLDER_MIME_TYPE,
            parents: [parentId],
        }),
    });

    return {
        id: created.id,
        name: created.name,
        parentId: created.parents?.[0] ?? null,
        webViewLink: created.webViewLink ?? null,
    };
}

export async function uploadGoogleDriveFile(input: {
    userId: string;
    fileName: string;
    contentType: string;
    body: Uint8Array;
    folderId?: string;
}): Promise<GoogleDriveUploadedAsset> {
    const connection = await getAuthorizedConnection(input.userId);
    const appFolder = await ensureGoogleDriveAppFolder(input.userId);
    const folderId = input.folderId || appFolder.id;
    const boundary = `socialupp-${randomBytes(12).toString('hex')}`;

    const metadataPart = Buffer.from(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({
            name: input.fileName,
            parents: [folderId],
        })}\r\n`,
        'utf8',
    );
    const mediaHeader = Buffer.from(
        `--${boundary}\r\nContent-Type: ${input.contentType || 'application/octet-stream'}\r\n\r\n`,
        'utf8',
    );
    const mediaBody = Buffer.from(input.body);
    const trailer = Buffer.from(`\r\n--${boundary}--`, 'utf8');

    const response = await fetch(
        `${GOOGLE_DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name,mimeType,size,webViewLink,webContentLink,parents`,
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${connection.accessToken}`,
                'Content-Type': `multipart/related; boundary=${boundary}`,
            },
            body: Buffer.concat([metadataPart, mediaHeader, mediaBody, trailer]),
            cache: 'no-store',
        },
    );

    const payload = await response.json() as {
        id?: string;
        name?: string;
        mimeType?: string;
        size?: string;
        webViewLink?: string;
        webContentLink?: string;
        parents?: string[];
        error?: {
            message?: string;
        };
    };

    if (!response.ok || !payload.id) {
        throw new Error(payload.error?.message || 'Failed to upload file to Google Drive.');
    }

    return {
        mediaRef: `gdrive://${payload.id}`,
        driveFileId: payload.id,
        driveFolderId: payload.parents?.[0] ?? folderId,
        name: payload.name ?? input.fileName,
        type: payload.mimeType ?? input.contentType,
        size: Number(payload.size ?? input.body.byteLength),
        webViewLink: payload.webViewLink ?? null,
        webContentLink: payload.webContentLink ?? null,
    };
}

export async function assertGoogleDriveFileAccessible(input: {
    ownerUserId: string;
    driveFileId: string;
}) {
    const connection = await getAuthorizedConnection(input.ownerUserId);

    await driveFetch(connection, `/files/${encodeURIComponent(input.driveFileId)}`, {
        query: {
            fields: 'id,name,size,mimeType,trashed',
        },
    });
}

export async function createGoogleDriveDownloadRequest(input: {
    ownerUserId: string;
    driveFileId: string;
    range?: string | null;
}) {
    const connection = await getAuthorizedConnection(input.ownerUserId);

    return fetch(
        `${GOOGLE_DRIVE_API_BASE_URL}/files/${encodeURIComponent(input.driveFileId)}?alt=media`,
        {
            headers: {
                Authorization: `Bearer ${connection.accessToken}`,
                ...(input.range ? { Range: input.range } : {}),
            },
            cache: 'no-store',
        },
    );
}
