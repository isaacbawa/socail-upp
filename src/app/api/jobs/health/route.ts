import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { metricsDeadLetterQueue, metricsIngestionQueue, trackingSchedulerQueue } from '@/server/queue/queues';
import { getQueueSloAlerts } from '@/server/queue/slo-alerts';
import { isQueueEnabled } from '@/server/queue/runtime';

export async function GET() {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isQueueEnabled()) {
        return NextResponse.json({
            data: {
                generatedAt: new Date().toISOString(),
                queueEnabled: false,
                queues: {
                    metricsIngestion: { waiting: 0, active: 0, delayed: 0, completed: 0, failed: 0 },
                    trackingScheduler: { waiting: 0, active: 0, delayed: 0, completed: 0, failed: 0 },
                    deadLetter: { waiting: 0, active: 0, delayed: 0, completed: 0, failed: 0 },
                },
                sloAlerts: [],
            },
        });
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
