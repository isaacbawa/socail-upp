import { Worker } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';
import { JOB_NAMES, QUEUE_NAMES, metricsIngestionQueue } from '@/server/queue/queues';
import { MetricsIngestionJobData, SchedulerJobData } from '@/server/queue/types';
import { listDueSubmissions, markTrackingScheduled } from '@/server/repositories/tracking-repository';
import { autoReplayDeadLetterJobs } from '@/server/queue/dead-letter-replay';

const worker = new Worker<SchedulerJobData>(
    QUEUE_NAMES.TRACKING_SCHEDULER,
    async () => {
        await autoReplayDeadLetterJobs();

        const dueSubmissions = await listDueSubmissions(500);

        for (const submission of dueSubmissions) {
            const job = await metricsIngestionQueue.add(
                JOB_NAMES.METRICS_INGESTION,
                {
                    submissionId: submission.submissionId,
                    campaignId: submission.campaignId,
                    platform: submission.platform,
                    postUrl: submission.postUrl,
                    scheduledFor: new Date().toISOString(),
                } satisfies MetricsIngestionJobData,
                {
                    jobId: `ingest:${submission.submissionId}:${Math.floor(Date.now() / (1000 * 60))}`,
                    attempts: 8,
                    backoff: {
                        type: 'exponential',
                        delay: 30_000,
                    },
                },
            );

            await markTrackingScheduled({
                submissionId: submission.submissionId,
                campaignId: submission.campaignId,
                queueJobId: String(job.id),
                scheduledFor: new Date(),
            });
        }
    },
    {
        connection: redisConnection,
        concurrency: 1,
    },
);

worker.on('completed', (job) => {
    console.log(`[scheduler-worker] completed scheduling job ${job.id}`);
});

worker.on('failed', (job, err) => {
    console.error(`[scheduler-worker] failed scheduling job ${job?.id}: ${err.message}`);
});

console.log('[scheduler-worker] started and listening for schedule ticks');
