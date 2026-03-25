import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { JOB_NAMES, mediaProcessingQueue } from '@/server/queue/queues';
import { resolveMediaAccessUrl } from '@/server/media/storage';
import { uploadGoogleDriveFile } from '@/server/google-drive/service';
import { upsertAuthedUser } from '@/server/repositories/platform-repository';
import { isQueueEnabled } from '@/server/queue/runtime';

const MAX_FILE_BYTES = 250 * 1024 * 1024; // 250 MB
const ALLOWED_TYPES = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-matroska',
]);

type UploadedAsset = {
    mediaRef: string;
    accessUrl: string;
    driveFileId: string;
    driveFolderId: string | null;
    name: string;
    size: number;
    type: string;
    webViewLink: string | null;
    webContentLink: string | null;
};

async function uploadSingleAsset(input: {
    ownerId: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    body: Uint8Array;
    folderId?: string;
}): Promise<UploadedAsset> {
    if (!ALLOWED_TYPES.has(input.contentType)) {
        throw new Error(`Unsupported file type: ${input.contentType || 'unknown'}.`);
    }

    if (input.sizeBytes > MAX_FILE_BYTES) {
        throw new Error(`File "${input.fileName}" exceeds 250MB limit.`);
    }

    const uploadResult = await uploadGoogleDriveFile({
        userId: input.ownerId,
        fileName: input.fileName,
        contentType: input.contentType,
        body: input.body,
        folderId: input.folderId,
    });

    const accessUrl = await resolveMediaAccessUrl(uploadResult.mediaRef);

    if (isQueueEnabled()) {
        try {
            await mediaProcessingQueue.add(
                JOB_NAMES.MEDIA_PROCESSING,
                {
                    mediaRef: uploadResult.mediaRef,
                    uploadedByUserId: input.ownerId,
                    uploadedAt: new Date().toISOString(),
                    originalName: input.fileName,
                    contentType: input.contentType,
                    sizeBytes: input.sizeBytes,
                },
                {
                    jobId: `media:${input.ownerId}:${crypto.randomUUID().replaceAll('-', '')}`,
                },
            );
        } catch (queueError) {
            console.warn(
                '[api/media/upload] Failed to queue media processing job. Queueing may be unavailable in development.',
                queueError instanceof Error ? queueError.message : String(queueError),
            );
        }
    }

    return {
        mediaRef: uploadResult.mediaRef,
        accessUrl,
        driveFileId: uploadResult.driveFileId,
        driveFolderId: uploadResult.driveFolderId,
        name: uploadResult.name,
        size: uploadResult.size,
        type: uploadResult.type,
        webViewLink: uploadResult.webViewLink,
        webContentLink: uploadResult.webContentLink,
    };
}

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const contentType = (request.headers.get('content-type') ?? '').toLowerCase();

    const user = await currentUser();
    const owner = await upsertAuthedUser({
        clerkUserId: userId,
        email: user?.primaryEmailAddress?.emailAddress,
        displayName: user?.fullName,
        role: 'OWNER',
    });

    const uploaded: UploadedAsset[] = [];

    try {
        const uploadMode = request.headers.get('x-upload-mode')?.toLowerCase();

        if (uploadMode === 'raw') {
            const url = new URL(request.url);
            const fileName = url.searchParams.get('fileName')?.trim();
            const folderId = url.searchParams.get('folderId')?.trim() || undefined;
            const declaredType = (url.searchParams.get('contentType') ?? request.headers.get('content-type') ?? '').trim();

            if (!fileName) {
                return NextResponse.json({ error: 'Missing fileName in upload query params.' }, { status: 400 });
            }

            if (!declaredType) {
                return NextResponse.json({ error: 'Missing content type for raw upload.' }, { status: 400 });
            }

            const rawBody = new Uint8Array(await request.arrayBuffer());
            if (rawBody.byteLength === 0) {
                return NextResponse.json({ error: 'Empty upload body.' }, { status: 400 });
            }

            const uploadedAsset = await uploadSingleAsset({
                ownerId: owner.id,
                fileName,
                contentType: declaredType,
                sizeBytes: rawBody.byteLength,
                body: rawBody,
                folderId,
            });
            uploaded.push(uploadedAsset);
        } else {
            if (!contentType.includes('multipart/form-data')) {
                return NextResponse.json(
                    { error: 'Invalid content type. Use multipart/form-data or raw upload mode.' },
                    { status: 415 },
                );
            }

            if (!contentType.includes('boundary=')) {
                return NextResponse.json(
                    { error: 'Malformed multipart request. Missing boundary in content type.' },
                    { status: 400 },
                );
            }

            let formData: FormData;
            try {
                formData = await request.formData();
            } catch (error) {
                console.error('[api/media/upload] Failed to parse multipart form data:', error);
                return NextResponse.json(
                    {
                        error: 'Failed to parse upload body. The request may be malformed or too large for the current server settings.',
                    },
                    { status: 400 },
                );
            }

            const folderIdValue = formData.get('folderId');
            const folderId = typeof folderIdValue === 'string' && folderIdValue.trim()
                ? folderIdValue.trim()
                : undefined;
            const files = formData.getAll('files');

            if (files.length === 0) {
                return NextResponse.json({ error: 'No files uploaded.' }, { status: 400 });
            }

            for (const entry of files) {
                if (!(entry instanceof File)) {
                    return NextResponse.json({ error: 'Invalid file payload.' }, { status: 400 });
                }

                const buffer = new Uint8Array(await entry.arrayBuffer());
                const uploadedAsset = await uploadSingleAsset({
                    ownerId: owner.id,
                    fileName: entry.name,
                    contentType: entry.type,
                    sizeBytes: entry.size,
                    body: buffer,
                    folderId,
                });

                uploaded.push(uploadedAsset);
            }
        }
    } catch (error) {
        console.error('[api/media/upload] Upload failed:', error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to upload to Google Drive.' },
            { status: 500 },
        );
    }

    if (uploaded.length === 0) {
        return NextResponse.json(
            { error: 'No files were successfully uploaded.' },
            { status: 400 },
        );
    }

    return NextResponse.json({
        data: {
            uploaded,
        },
    });
}
