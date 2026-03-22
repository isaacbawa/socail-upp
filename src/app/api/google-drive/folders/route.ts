import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createGoogleDriveFolder } from '@/server/google-drive/service';
import { upsertAuthedUser } from '@/server/repositories/platform-repository';

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const payload = await request.json() as {
            name?: string;
            parentId?: string;
        };

        const user = await currentUser();
        const owner = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
            role: 'OWNER',
        });

        const folder = await createGoogleDriveFolder({
            userId: owner.id,
            name: payload.name ?? '',
            parentId: payload.parentId,
        });

        return NextResponse.json({ data: folder }, { status: 201 });
    } catch (error) {
        return NextResponse.json(
            { error: error instanceof Error ? error.message : 'Failed to create Google Drive folder.' },
            { status: 400 },
        );
    }
}
