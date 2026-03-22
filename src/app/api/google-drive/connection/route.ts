import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { getGoogleDriveConnectionStatus } from '@/server/google-drive/service';
import { upsertAuthedUser } from '@/server/repositories/platform-repository';

export async function GET(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await currentUser();
    const owner = await upsertAuthedUser({
        clerkUserId: userId,
        email: user?.primaryEmailAddress?.emailAddress,
        displayName: user?.fullName,
        role: 'OWNER',
    });

    try {
        const status = await getGoogleDriveConnectionStatus(owner.id);
        const returnTo = request.nextUrl.searchParams.get('returnTo') || '/owner/campaigns/new';

        return NextResponse.json({
            data: {
                ...status,
                connectUrl: `/api/google-drive/oauth/start?returnTo=${encodeURIComponent(returnTo)}`,
            },
        });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to load Google Drive connection.' },
            { status: 400 },
        );
    }
}
