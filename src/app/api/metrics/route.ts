import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@clerk/nextjs/server';
import { recordMetrics } from '@/server/repositories/platform-repository';

const metricsPayloadSchema = z.object({
    submissionId: z.string().min(2),
    views: z.number().int().nonnegative(),
    likes: z.number().int().nonnegative().nullable(),
    comments: z.number().int().nonnegative().nullable(),
});

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await request.json();
    const parsed = metricsPayloadSchema.safeParse(payload);

    if (!parsed.success) {
        return NextResponse.json(
            { error: 'Invalid metrics payload', details: parsed.error.flatten() },
            { status: 400 },
        );
    }

    try {
        const snapshot = await recordMetrics(
            parsed.data.submissionId,
            parsed.data.views,
            parsed.data.likes,
            parsed.data.comments,
        );

        return NextResponse.json({ data: snapshot }, { status: 201 });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to record metrics' },
            { status: 400 },
        );
    }
}
