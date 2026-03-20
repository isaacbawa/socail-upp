import { auth, currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { findAuthedUserByClerkId, upsertAuthedUser } from '@/server/repositories/platform-repository';

export default async function StudioEntryPage() {
    const { userId } = await auth();

    if (!userId) {
        redirect('/');
    }

    let user = await findAuthedUserByClerkId(userId);

    if (!user) {
        const clerkUser = await currentUser();
        user = await upsertAuthedUser({
            clerkUserId: userId,
            email: clerkUser?.primaryEmailAddress?.emailAddress,
            displayName: clerkUser?.fullName,
        });
    }

    if (user.role === 'DISTRIBUTOR') {
        redirect('/studio/distributor');
    }

    redirect('/studio/creator');
}
