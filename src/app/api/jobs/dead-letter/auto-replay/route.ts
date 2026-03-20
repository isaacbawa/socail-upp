import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { autoReplayDeadLetterJobs } from '@/server/queue/dead-letter-replay';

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

    const result = await autoReplayDeadLetterJobs();

    return NextResponse.json({
        data: {
            ...result,
            executedAt: new Date().toISOString(),
        },
    });
}
