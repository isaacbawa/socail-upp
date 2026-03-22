import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { JOB_NAMES, mediaProcessingQueue } from '@/server/queue/queues';
import { resolveMediaAccessUrl } from '@/server/media/storage';
import { uploadGoogleDriveFile } from '@/server/google-drive/service';
import { upsertAuthedUser } from '@/server/repositories/platform-repository';

const MAX_FILE_BYTES = 250 * 1024 * 1024; // 250 MB
const ALLOWED_TYPES = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-matroska',
]);

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await currentUser();
    const owner = await upsertAuthedUser({
        clerkUserId: userId,
        email: user?.primaryEmailAddress?.emailAddress,
        displayName: user?.fullName,
        role: 'OWNER',
    });

    const formData = await request.formData();
    const folderIdValue = formData.get('folderId');
    const folderId = typeof folderIdValue === 'string' && folderIdValue.trim()
        ? folderIdValue.trim()
        : undefined;
    const files = formData.getAll('files');

    if (files.length === 0) {
        return NextResponse.json({ error: 'No files uploaded.' }, { status: 400 });
    }

    const uploaded: Array<{
        mediaRef: string;
        accessUrl: string;
        driveFileId: string;
        driveFolderId: string | null;
        name: string;
        size: number;
        type: string;
        webViewLink: string | null;
        webContentLink: string | null;
    }> = [];

    try {
        for (const entry of files) {
            if (!(entry instanceof File)) {
                return NextResponse.json({ error: 'Invalid file payload.' }, { status: 400 });
            }

            if (!ALLOWED_TYPES.has(entry.type)) {
                return NextResponse.json(
                    { error: `Unsupported file type: ${entry.type || 'unknown'}.` },
                    { status: 400 },
                );
            }

            if (entry.size > MAX_FILE_BYTES) {
                return NextResponse.json(
                    { error: `File "${entry.name}" exceeds 250MB limit.` },
                    { status: 400 },
                );
            }

            const buffer = new Uint8Array(await entry.arrayBuffer());
            const uploadResult = await uploadGoogleDriveFile({
                userId: owner.id,
                fileName: entry.name,
                contentType: entry.type,
                body: buffer,
                folderId,
            });

            const accessUrl = await resolveMediaAccessUrl(uploadResult.mediaRef);

            uploaded.push({
                mediaRef: uploadResult.mediaRef,
                accessUrl,
                driveFileId: uploadResult.driveFileId,
                driveFolderId: uploadResult.driveFolderId,
                name: uploadResult.name,
                size: uploadResult.size,
                type: uploadResult.type,
                webViewLink: uploadResult.webViewLink,
                webContentLink: uploadResult.webContentLink,
            });

            await mediaProcessingQueue.add(
                JOB_NAMES.MEDIA_PROCESSING,
                {
                    mediaRef: uploadResult.mediaRef,
                    uploadedByUserId: owner.id,
                    uploadedAt: new Date().toISOString(),
                    originalName: entry.name,
                    contentType: entry.type,
                    sizeBytes: entry.size,
                },
                {
                    jobId: `media:${owner.id}:${crypto.randomUUID().replaceAll('-', '')}`,
                },
            );
        }
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to upload to Google Drive.' },
            { status: 400 },
        );
    }

    return NextResponse.json({
        data: {
            uploaded,
        },
    });
}
