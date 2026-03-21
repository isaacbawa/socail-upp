import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { resolveMediaAccessUrl } from '@/server/media/storage';

export async function GET(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ref = request.nextUrl.searchParams.get('ref');
    if (!ref) {
        return NextResponse.json({ error: 'Missing media ref.' }, { status: 400 });
    }

    try {
        const url = await resolveMediaAccessUrl(ref);
        return NextResponse.json({ data: { ref, url } });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to resolve media URL.' },
            { status: 400 },
        );
    }
}

