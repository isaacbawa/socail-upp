export function mediaRefFromDriveFileId(fileId: string): string {
    return `gdrive://${fileId}`;
}

export function isExternalMediaUrl(value: string): boolean {
    return /^https?:\/\//i.test(value);
}

export function isGoogleDriveMediaRef(value: string): boolean {
    return value.startsWith('gdrive://');
}

export function parseMediaRef(mediaRef: string): { provider: 'gdrive' | 'external'; path: string } {
    if (isGoogleDriveMediaRef(mediaRef)) {
        return { provider: 'gdrive', path: mediaRef.replace('gdrive://', '') };
    }

    return { provider: 'external', path: mediaRef };
}

function getAppBaseUrl(): string {
    const value = process.env.NEXT_PUBLIC_APP_URL?.trim();
    return value ? value.replace(/\/+$/, '') : '';
}

export async function resolveMediaAccessUrl(mediaRef: string): Promise<string> {
    const parsed = parseMediaRef(mediaRef);

    if (parsed.provider === 'external') {
        return parsed.path;
    }

    const baseUrl = getAppBaseUrl();
    const relativePath = `/api/media/download?ref=${encodeURIComponent(mediaRef)}`;
    return baseUrl ? `${baseUrl}${relativePath}` : relativePath;
}
