import { HeadObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Worker } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';
import { QUEUE_NAMES } from '@/server/queue/queues';
import { MediaProcessingJobData, MediaProcessingJobName } from '@/server/queue/types';
import { isS3Enabled, parseMediaRef } from '@/server/media/storage';

function getS3Client(): S3Client {
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

    if (!region || !accessKeyId || !secretAccessKey) {
        throw new Error('Missing AWS credentials for media-processing worker.');
    }

    return new S3Client({
        region,
        credentials: {
            accessKeyId,
            secretAccessKey,
        },
    });
}

function getBucket(): string {
    const bucket = process.env.S3_MEDIA_BUCKET;
    if (!bucket) {
        throw new Error('S3_MEDIA_BUCKET is required for media-processing worker.');
    }
    return bucket;
}

const worker = new Worker<MediaProcessingJobData, void, MediaProcessingJobName>(
    QUEUE_NAMES.MEDIA_PROCESSING,
    async (job) => {
        const parsed = parseMediaRef(job.data.mediaRef);
        if (parsed.provider === 'local') {
            // Local-dev fallback path: no-op validation.
            return;
        }

        if (!isS3Enabled()) {
            throw new Error('S3 media processing job received but S3 is disabled.');
        }

        const client = getS3Client();
        const bucket = getBucket();
        await client.send(new HeadObjectCommand({
            Bucket: bucket,
            Key: parsed.path,
        }));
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

