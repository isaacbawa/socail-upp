import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import {
    findAuthedUserByClerkId,
    getCampaignById,
    getCampaignEarnings,
} from '@/server/repositories/platform-repository';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id: campaignId } = await params;

        const user = await findAuthedUserByClerkId(userId);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const campaign = await getCampaignById(campaignId);
        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
        }

        // Verify the user is the campaign owner
        if (campaign.ownerId !== user.id && user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Unauthorized to view this campaign earnings.' },
                { status: 403 },
            );
        }

        // Get distributor earnings for this campaign
        const earnings = await getCampaignEarnings(campaignId);

        // Calculate totals
        const totalEarningsGHS = earnings.reduce(
            (sum, e) => sum + parseFloat(e.totalEarnings),
            0,
        );
        const totalViews = earnings.reduce((sum, e) => sum + e.totalViewsTracked, 0);

        return NextResponse.json({
            data: {
                campaignId,
                campaignTitle: campaign.title,
                totalDistributorEarnings: totalEarningsGHS.toFixed(2),
                totalDistributorViews: totalViews,
                distributors: earnings,
            },
        });
    } catch (error) {
        console.error('[api/campaigns/[id]/earnings] Failed to fetch earnings:', error);
        return NextResponse.json(
            { error: 'Failed to fetch campaign earnings.' },
            { status: 500 },
        );
    }
}
