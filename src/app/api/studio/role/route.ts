import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { findAuthedUserByClerkId, upsertAuthedUser } from '@/server/repositories/platform-repository';
import { isMissingRelationError } from '@/server/db/errors';

export async function GET() {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        let platformUser = await findAuthedUserByClerkId(userId);

        if (!platformUser) {
            const user = await currentUser();
            platformUser = await upsertAuthedUser({
                clerkUserId: userId,
                email: user?.primaryEmailAddress?.emailAddress,
                displayName: user?.fullName,
            });
        }

        return NextResponse.json({
            data: {
                id: platformUser.id,
                role: platformUser.role,
                isPaid: platformUser.role === 'ADMIN' || platformUser.role === 'OWNER',
            },
        });
    } catch (error) {
        if (isMissingRelationError(error)) {
            return NextResponse.json(
                { error: 'Database schema is not initialized. Run migrations and retry.' },
                { status: 503 },
            );
        }

        throw error;
    }
}

export async function POST(request: Request) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = (await request.json()) as { role?: 'OWNER' | 'DISTRIBUTOR' };
        if (!payload.role || !['OWNER', 'DISTRIBUTOR'].includes(payload.role)) {
            return NextResponse.json({ error: 'Invalid role selection' }, { status: 400 });
        }

        const user = await currentUser();
        const platformUser = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
            role: payload.role,
        });

        return NextResponse.json({
            data: {
                id: platformUser.id,
                role: platformUser.role,
            },
        });
    } catch (error) {
        if (isMissingRelationError(error)) {
            return NextResponse.json(
                { error: 'Database schema is not initialized. Run migrations and retry.' },
                { status: 503 },
            );
        }

        throw error;
    }
}
