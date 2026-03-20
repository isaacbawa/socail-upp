import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getCampaignById } from '@/server/repositories/platform-repository';

export async function GET(
    _request: Request,
    context: { params: Promise<{ id: string }> },
) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const campaign = await getCampaignById(params.id);

    if (!campaign) {
        return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    return NextResponse.json({ data: campaign });
}
