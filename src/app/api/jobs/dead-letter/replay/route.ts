import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { JOB_NAMES, metricsDeadLetterQueue, metricsIngestionQueue } from '@/server/queue/queues';
import { getSubmissionReplayContext, markTrackingScheduled } from '@/server/repositories/tracking-repository';
import { validateReplayPolicy } from '@/server/queue/dead-letter-replay';
import { DeadLetterJobData } from '@/server/queue/types';
import { isQueueEnabled } from '@/server/queue/runtime';

const replaySchema = z.object({
    deadLetterJobId: z.string().min(1),
});

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isQueueEnabled()) {
        return NextResponse.json(
            { error: 'Queue orchestration is disabled in this environment.' },
            { status: 503 },
        );
    }

    const payload = await request.json();
    const parsed = replaySchema.safeParse(payload);
    if (!parsed.success) {
        return NextResponse.json({ error: 'Invalid replay payload', details: parsed.error.flatten() }, { status: 400 });
    }

    const deadLetterJob = await metricsDeadLetterQueue.getJob(parsed.data.deadLetterJobId);
    if (!deadLetterJob) {
        return NextResponse.json({ error: 'Dead-letter job not found' }, { status: 404 });
    }

    const deadLetterData = deadLetterJob.data as DeadLetterJobData;
    const policy = validateReplayPolicy(deadLetterData);
    if (!policy.allowed) {
        return NextResponse.json({ error: policy.reason ?? 'Replay policy denied' }, { status: 400 });
    }

    const replayContext = await getSubmissionReplayContext(deadLetterData.submissionId);
    if (!replayContext) {
        return NextResponse.json({ error: 'Submission replay context not found' }, { status: 404 });
    }

    const now = new Date();
    const requeuedJob = await metricsIngestionQueue.add(
        JOB_NAMES.METRICS_INGESTION,
        {
            submissionId: replayContext.submissionId,
            campaignId: replayContext.campaignId,
            platform: replayContext.platform,
            postUrl: replayContext.postUrl,
            scheduledFor: now.toISOString(),
            deadLetterReplayCount: deadLetterData.replayCount + 1,
        },
        {
            jobId: `replay:${replayContext.submissionId}:${Math.floor(now.getTime() / 1000)}`,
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
        scheduledFor: now,
    });

    await deadLetterJob.remove();

    return NextResponse.json({
        data: {
            requeuedJobId: String(requeuedJob.id),
            replayedAt: now.toISOString(),
        },
    });
}
