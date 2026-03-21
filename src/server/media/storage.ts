import { randomUUID } from 'crypto';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const DEFAULT_SIGNED_URL_EXPIRES_SECONDS = 60 * 30;

function getEnv(name: string): string | undefined {
    const value = process.env[name];
    return value && value.trim().length > 0 ? value.trim() : undefined;
}

export function isS3Enabled(): boolean {
    return Boolean(
        getEnv('AWS_REGION') &&
        getEnv('AWS_ACCESS_KEY_ID') &&
        getEnv('AWS_SECRET_ACCESS_KEY') &&
        getEnv('S3_MEDIA_BUCKET'),
    );
}

function getS3Client(): S3Client {
    const region = getEnv('AWS_REGION');
    const accessKeyId = getEnv('AWS_ACCESS_KEY_ID');
    const secretAccessKey = getEnv('AWS_SECRET_ACCESS_KEY');

    if (!region || !accessKeyId || !secretAccessKey) {
        throw new Error('Missing AWS S3 credentials (AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY).');
    }

    return new S3Client({
        region,
        credentials: {
            accessKeyId,
            secretAccessKey,
        },
    });
}

function getS3Bucket(): string {
    const bucket = getEnv('S3_MEDIA_BUCKET');
    if (!bucket) {
        throw new Error('S3_MEDIA_BUCKET is required.');
    }
    return bucket;
}

function sanitizeFileName(value: string): string {
    return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function createMediaObjectKey(input: { userId: string; fileName: string }): string {
    const extension = input.fileName.includes('.') ? `.${input.fileName.split('.').pop()}` : '.mp4';
    const base = sanitizeFileName(input.fileName.replace(/\.[^.]+$/, '')) || 'video';
    return `media/${input.userId}/${Date.now()}_${randomUUID().replaceAll('-', '')}_${base}${extension}`;
}

export function mediaRefFromS3Key(key: string): string {
    return `s3://${key}`;
}

export function parseMediaRef(mediaRef: string): { provider: 's3' | 'local'; path: string } {
    if (mediaRef.startsWith('s3://')) {
        return { provider: 's3', path: mediaRef.replace('s3://', '') };
    }
    if (mediaRef.startsWith('/uploads/')) {
        return { provider: 'local', path: mediaRef };
    }
    return { provider: 'local', path: mediaRef };
}

export async function uploadToMediaStorage(input: {
    userId: string;
    fileName: string;
    contentType: string;
    body: Uint8Array;
}): Promise<{ mediaRef: string }> {
    if (!isS3Enabled()) {
        throw new Error('S3 media storage is not enabled.');
    }

    const client = getS3Client();
    const bucket = getS3Bucket();
    const key = createMediaObjectKey({ userId: input.userId, fileName: input.fileName });

    await client.send(new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: input.body,
        ContentType: input.contentType,
    }));

    return { mediaRef: mediaRefFromS3Key(key) };
}

export async function resolveMediaAccessUrl(mediaRef: string): Promise<string> {
    const parsed = parseMediaRef(mediaRef);
    if (parsed.provider === 'local') {
        return parsed.path;
    }

    if (!isS3Enabled()) {
        throw new Error('Cannot resolve S3 media access URL without S3 configuration.');
    }

    const expiresIn = Number(getEnv('MEDIA_SIGNED_URL_EXPIRES_SECONDS') ?? DEFAULT_SIGNED_URL_EXPIRES_SECONDS);
    const client = getS3Client();
    const bucket = getS3Bucket();

    return getSignedUrl(client, new GetObjectCommand({
        Bucket: bucket,
        Key: parsed.path,
    }), {
        expiresIn: Math.max(60, Math.min(expiresIn, 60 * 60 * 24)),
    });
}

