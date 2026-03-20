import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { activateCampaignByAdmin, activateCampaignIfPaid, upsertAuthedUser } from '@/server/repositories/platform-repository';

export async function POST(
    _request: Request,
    context: { params: Promise<{ id: string }> },
) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;

    try {
        const user = await currentUser();
        const platformUser = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
        });

        if (platformUser.role === 'ADMIN') {
            const campaign = await activateCampaignByAdmin(params.id);
            return NextResponse.json({ data: campaign });
        }

        const campaign = await activateCampaignIfPaid(params.id);
        return NextResponse.json({ data: campaign });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to activate campaign' },
            { status: 400 },
        );
    }
}
