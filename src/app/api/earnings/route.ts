import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import {
    findAuthedUserByClerkId,
    getDistributorEarnings,
    getTotalDistributorEarnings,
} from '@/server/repositories/platform-repository';

export async function GET(request: NextRequest) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const user = await findAuthedUserByClerkId(userId);
        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // Get breakdown by campaign
        const earnings = await getDistributorEarnings(user.id);

        // Get total earnings across all campaigns
        const totals = await getTotalDistributorEarnings(user.id);

        return NextResponse.json({
            data: {
                totalEarnings: totals.totalEarnings,
                totalViews: totals.totalViews,
                campaigns: earnings,
            },
        });
    } catch (error) {
        console.error('[api/earnings] Failed to fetch earnings:', error);
        return NextResponse.json(
            { error: 'Failed to fetch earnings.' },
            { status: 500 },
        );
    }
}
