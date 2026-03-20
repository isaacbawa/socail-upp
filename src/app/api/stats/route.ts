import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { campaignStats } from '@/server/repositories/platform-repository';

export async function GET() {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stats = await campaignStats();
    return NextResponse.json({ data: stats });
}
