import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { JOB_NAMES, trackingSchedulerQueue } from '@/server/queue/queues';
import { isQueueEnabled } from '@/server/queue/runtime';

function isValidCronSecret(request: Request): boolean {
    const expected = process.env.INTERNAL_CRON_SECRET;
    if (!expected) return false;

    const provided = request.headers.get('x-internal-cron-secret');
    return provided === expected;
}

export async function POST(request: Request) {
    const { userId } = await auth();

    if (!userId && !isValidCronSecret(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isQueueEnabled()) {
        return NextResponse.json(
            { error: 'Queue orchestration is disabled in this environment.' },
            { status: 503 },
        );
    }

    const now = new Date();
    const trigger = userId ? 'MANUAL' : 'CRON';

    const job = await trackingSchedulerQueue.add(
        JOB_NAMES.TRACKING_SCHEDULER_TICK,
        {
            trigger,
            requestedAt: now.toISOString(),
        },
        {
            jobId: `schedule:${trigger}:${Math.floor(now.getTime() / (1000 * 60))}`,
        },
    );

    return NextResponse.json({
        data: {
            queueJobId: String(job.id),
            queue: 'tracking-scheduler',
            enqueuedAt: now.toISOString(),
        },
    });
}
