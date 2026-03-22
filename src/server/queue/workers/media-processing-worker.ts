import { Worker } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';
import { QUEUE_NAMES } from '@/server/queue/queues';
import { MediaProcessingJobData, MediaProcessingJobName } from '@/server/queue/types';
import { assertGoogleDriveFileAccessible } from '@/server/google-drive/service';
import { parseMediaRef } from '@/server/media/storage';

const worker = new Worker<MediaProcessingJobData, void, MediaProcessingJobName>(
    QUEUE_NAMES.MEDIA_PROCESSING,
    async (job) => {
        const parsed = parseMediaRef(job.data.mediaRef);
        if (parsed.provider !== 'gdrive') {
            return;
        }

        await assertGoogleDriveFileAccessible({
            ownerUserId: job.data.uploadedByUserId,
            driveFileId: parsed.path,
        });
    },
    {
        connection: redisConnection,
        concurrency: 5,
    },
);

worker.on('completed', (job) => {
    console.log(`[media-processing-worker] completed job ${job.id}`);
});

worker.on('failed', (job, err) => {
    console.error(`[media-processing-worker] failed job ${job?.id}: ${err.message}`);
});

console.log('[media-processing-worker] started and listening for media-processing jobs');
