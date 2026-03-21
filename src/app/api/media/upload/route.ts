import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { JOB_NAMES, mediaProcessingQueue } from '@/server/queue/queues';
import { isS3Enabled, uploadToMediaStorage } from '@/server/media/storage';

const MAX_FILE_BYTES = 250 * 1024 * 1024; // 250 MB
const ALLOWED_TYPES = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-matroska',
]);

function sanitizeFileName(input: string): string {
    return input.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const files = formData.getAll('files');

    if (files.length === 0) {
        return NextResponse.json({ error: 'No files uploaded.' }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', userId);
    await mkdir(uploadDir, { recursive: true });

    const uploaded: Array<{
        mediaRef: string;
        accessUrl: string;
        name: string;
        size: number;
        type: string;
    }> = [];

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

        const buffer = Buffer.from(await entry.arrayBuffer());
        let mediaRef: string;
        let accessUrl: string;

        if (isS3Enabled()) {
            const uploadResult = await uploadToMediaStorage({
                userId,
                fileName: entry.name,
                contentType: entry.type,
                body: new Uint8Array(buffer),
            });
            mediaRef = uploadResult.mediaRef;
            accessUrl = '/api/media/access?ref=' + encodeURIComponent(mediaRef);
        } else {
            const extension = path.extname(entry.name) || '.mp4';
            const baseName = sanitizeFileName(path.basename(entry.name, extension));
            const fileName = `${Date.now()}_${crypto.randomUUID().replaceAll('-', '')}_${baseName}${extension}`;
            const filePath = path.join(uploadDir, fileName);
            await writeFile(filePath, buffer);

            mediaRef = `/uploads/${userId}/${fileName}`;
            accessUrl = mediaRef;
        }

        uploaded.push({
            mediaRef,
            accessUrl,
            name: entry.name,
            size: entry.size,
            type: entry.type,
        });

        await mediaProcessingQueue.add(
            JOB_NAMES.MEDIA_PROCESSING,
            {
                mediaRef,
                uploadedByUserId: userId,
                uploadedAt: new Date().toISOString(),
                originalName: entry.name,
                contentType: entry.type,
                sizeBytes: entry.size,
            },
            {
                jobId: `media:${userId}:${crypto.randomUUID().replaceAll('-', '')}`,
            },
        );
    }

    return NextResponse.json({
        data: {
            uploaded,
        },
    });
}
