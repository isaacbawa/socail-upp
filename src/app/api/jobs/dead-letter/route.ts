import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { metricsDeadLetterQueue } from '@/server/queue/queues';

export async function GET() {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const jobs = await metricsDeadLetterQueue.getJobs(['waiting', 'delayed', 'failed', 'active'], 0, 49, true);

    return NextResponse.json({
        data: jobs.map((job) => ({
            id: String(job.id),
            name: job.name,
            attemptsMade: job.attemptsMade,
            data: job.data,
            replayCount: job.data?.replayCount ?? 0,
            failedReason: job.failedReason,
            timestamp: job.timestamp,
            processedOn: job.processedOn,
            finishedOn: job.finishedOn,
        })),
    });
}
