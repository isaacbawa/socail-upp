import { Worker } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';
import { JOB_NAMES, QUEUE_NAMES, metricsDeadLetterQueue } from '@/server/queue/queues';
import { MetricsIngestionJobData, MetricsIngestionJobName } from '@/server/queue/types';
import {
    getLatestMetricsSnapshot,
    getSubmissionTrackingContext,
    markTrackingFailed,
    markTrackingRetrying,
    markTrackingStarted,
    markTrackingSucceeded,
} from '@/server/repositories/tracking-repository';
import { recordMetrics } from '@/server/repositories/platform-repository';
import { calculateNextTrackingRun } from '@/server/tracking/windows';
import { fetchPlatformMetrics } from '@/server/tracking/providers';

function computeNextRetryAt(input: { attemptsMade: number; baseDelayMs: number }): Date {
    const exponent = Math.max(input.attemptsMade, 1);
    const delayMs = input.baseDelayMs * 2 ** (exponent - 1);
    return new Date(Date.now() + delayMs);
}

const worker = new Worker<MetricsIngestionJobData, void, MetricsIngestionJobName>(
    QUEUE_NAMES.METRICS_INGESTION,
    async (job) => {
        const queueJobId = String(job.id);
        await markTrackingStarted(queueJobId, job.attemptsMade);

        try {
            const latest = await getLatestMetricsSnapshot(job.data.submissionId);
            const previousViews = latest?.views ?? 0;

            const fetched = await fetchPlatformMetrics({
                platform: job.data.platform,
                postUrl: job.data.postUrl,
                previousViews,
            });

            await recordMetrics(job.data.submissionId, fetched.views, fetched.likes, fetched.comments);

            const context = await getSubmissionTrackingContext(job.data.submissionId);
            const nextRunAt = context
                ? calculateNextTrackingRun({
                    submittedAt: context.submittedAt,
                    campaignEndsAt: context.campaignEndsAt,
                    now: new Date(),
                })
                : null;

            await markTrackingSucceeded({
                queueJobId,
                attemptsMade: job.attemptsMade,
                submissionId: job.data.submissionId,
                nextRunAt,
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Metrics ingestion failed.';
            const attempts = job.opts.attempts ?? 1;
            const backoffDelay =
                typeof job.opts.backoff === 'object' && typeof job.opts.backoff.delay === 'number'
                    ? job.opts.backoff.delay
                    : 30_000;

            if (job.attemptsMade + 1 >= attempts) {
                await markTrackingFailed({
                    queueJobId,
                    attemptsMade: job.attemptsMade + 1,
                    errorMessage: message,
                });

                await metricsDeadLetterQueue.add(
                    JOB_NAMES.METRICS_DEAD_LETTER,
                    {
                        queueJobId,
                        submissionId: job.data.submissionId,
                        campaignId: job.data.campaignId,
                        platform: job.data.platform,
                        postUrl: job.data.postUrl,
                        attemptsMade: job.attemptsMade + 1,
                        finalErrorMessage: message,
                        failedAt: new Date().toISOString(),
                        replayCount: job.data.deadLetterReplayCount ?? 0,
                    },
                    {
                        jobId: `dlq:${queueJobId}`,
                    },
                );
            } else {
                await markTrackingRetrying({
                    queueJobId,
                    attemptsMade: job.attemptsMade + 1,
                    nextAttemptAt: computeNextRetryAt({
                        attemptsMade: job.attemptsMade + 1,
                        baseDelayMs: backoffDelay,
                    }),
                    errorMessage: message,
                });
            }

            throw error;
        }
    },
    {
        connection: redisConnection,
        concurrency: 10,
    },
);

worker.on('completed', (job) => {
    console.log(`[tracking-worker] completed job ${job.id}`);
});

worker.on('failed', (job, err) => {
    console.error(`[tracking-worker] failed job ${job?.id}: ${err.message}`);
});

console.log('[tracking-worker] started and listening for metrics ingestion jobs');
