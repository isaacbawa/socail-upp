import { NextResponse } from 'next/server';
import { createClipSchema } from '@/lib/validation';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createClip, upsertAuthedUser } from '@/server/repositories/platform-repository';

export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> },
) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const payload = await request.json();
    const parsed = createClipSchema.safeParse(payload);

    if (!parsed.success) {
        return NextResponse.json(
            { error: 'Invalid clip payload', details: parsed.error.flatten() },
            { status: 400 },
        );
    }

    try {
        const user = await currentUser();
        const distributor = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
            role: 'DISTRIBUTOR',
        });

        const clip = await createClip(params.id, distributor.id, parsed.data);
        return NextResponse.json({ data: clip }, { status: 201 });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to create clip' },
            { status: 400 },
        );
    }
}
