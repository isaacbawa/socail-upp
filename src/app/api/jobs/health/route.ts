import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { metricsDeadLetterQueue, metricsIngestionQueue, trackingSchedulerQueue } from '@/server/queue/queues';
import { getQueueSloAlerts } from '@/server/queue/slo-alerts';

export async function GET() {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [ingestionCounts, schedulerCounts, dlqCounts, sloAlerts] = await Promise.all([
        metricsIngestionQueue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed'),
        trackingSchedulerQueue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed'),
        metricsDeadLetterQueue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed'),
        getQueueSloAlerts(),
    ]);

    return NextResponse.json({
        data: {
            generatedAt: new Date().toISOString(),
            queues: {
                metricsIngestion: ingestionCounts,
                trackingScheduler: schedulerCounts,
                deadLetter: dlqCounts,
            },
            sloAlerts,
        },
    });
}
