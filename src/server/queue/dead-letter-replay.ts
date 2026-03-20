import { JOB_NAMES, metricsDeadLetterQueue, metricsIngestionQueue } from '@/server/queue/queues';
import { DeadLetterJobData } from '@/server/queue/types';
import { getSubmissionReplayContext, markTrackingScheduled } from '@/server/repositories/tracking-repository';

const AUTO_REPLAY_MAX_ATTEMPTS = Number(process.env.DLQ_AUTO_REPLAY_MAX_ATTEMPTS ?? 3);
const AUTO_REPLAY_WINDOW_HOURS = Number(process.env.DLQ_AUTO_REPLAY_WINDOW_HOURS ?? 24);
const AUTO_REPLAY_BATCH_SIZE = Number(process.env.DLQ_AUTO_REPLAY_BATCH_SIZE ?? 20);

function getAgeMs(failedAt: string, now: Date): number {
    return now.getTime() - new Date(failedAt).getTime();
}

function isWithinReplayWindow(failedAt: string, now: Date): boolean {
    return getAgeMs(failedAt, now) <= AUTO_REPLAY_WINDOW_HOURS * 60 * 60 * 1000;
}

export function validateReplayPolicy(data: DeadLetterJobData, now = new Date()): { allowed: boolean; reason?: string } {
    if (data.replayCount >= AUTO_REPLAY_MAX_ATTEMPTS) {
        return { allowed: false, reason: 'Replay attempts exceeded policy maximum.' };
    }

    if (!isWithinReplayWindow(data.failedAt, now)) {
        return { allowed: false, reason: 'Dead-letter job exceeded replay window.' };
    }

    return { allowed: true };
}

export async function autoReplayDeadLetterJobs(): Promise<{
    scanned: number;
    replayed: number;
    skipped: number;
}> {
    const now = new Date();
    const jobs = await metricsDeadLetterQueue.getJobs(['waiting', 'delayed'], 0, AUTO_REPLAY_BATCH_SIZE - 1, true);

    let replayed = 0;
    let skipped = 0;

    for (const job of jobs) {
        const data = job.data as DeadLetterJobData;
        const validation = validateReplayPolicy(data, now);

        if (!validation.allowed) {
            skipped += 1;
            continue;
        }

        const replayContext = await getSubmissionReplayContext(data.submissionId);
        if (!replayContext) {
            skipped += 1;
            continue;
        }

        const requeueTime = new Date();
        const requeuedJob = await metricsIngestionQueue.add(
            JOB_NAMES.METRICS_INGESTION,
            {
                submissionId: replayContext.submissionId,
                campaignId: replayContext.campaignId,
                platform: replayContext.platform,
                postUrl: replayContext.postUrl,
                scheduledFor: requeueTime.toISOString(),
                deadLetterReplayCount: data.replayCount + 1,
            },
            {
                jobId: `replay:auto:${replayContext.submissionId}:${Math.floor(requeueTime.getTime() / 1000)}`,
                attempts: 8,
                backoff: {
                    type: 'exponential',
                    delay: 30_000,
                },
            },
        );

        await markTrackingScheduled({
            submissionId: replayContext.submissionId,
            campaignId: replayContext.campaignId,
            queueJobId: String(requeuedJob.id),
            scheduledFor: requeueTime,
        });

        await job.remove();
        replayed += 1;
    }

    return {
        scanned: jobs.length,
        replayed,
        skipped,
    };
}
