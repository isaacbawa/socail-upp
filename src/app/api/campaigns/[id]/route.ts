import { NextResponse } from 'next/server';
import { getCampaignById } from '@/server/repositories/platform-repository';

export async function GET(
    _request: Request,
    context: { params: Promise<{ id: string }> },
) {
    // Campaign details are PUBLIC - anyone can view
    // Authentication is only required for join/edit operations

    const params = await context.params;
    const campaign = await getCampaignById(params.id);

    if (!campaign) {
        return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    return NextResponse.json({ data: campaign });
}
