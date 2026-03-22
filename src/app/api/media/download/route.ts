import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { createGoogleDriveDownloadRequest } from '@/server/google-drive/service';
import { db } from '@/server/db/client';
import { campaignContentAssets, campaignParticipants, campaigns } from '@/server/db/schema';
import { findAuthedUserByClerkId, upsertAuthedUser } from '@/server/repositories/platform-repository';
import { parseMediaRef } from '@/server/media/storage';

const PASSTHROUGH_HEADERS = [
    'accept-ranges',
    'cache-control',
    'content-disposition',
    'content-length',
    'content-range',
    'content-type',
    'etag',
    'last-modified',
];

export async function GET(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ref = request.nextUrl.searchParams.get('ref');
    if (!ref) {
        return NextResponse.json({ error: 'Missing media ref.' }, { status: 400 });
    }

    const parsed = parseMediaRef(ref);
    if (parsed.provider === 'external') {
        return NextResponse.redirect(parsed.path);
    }

    const viewer =
        await findAuthedUserByClerkId(userId) ??
        await (async () => {
            const user = await currentUser();
            return upsertAuthedUser({
                clerkUserId: userId,
                email: user?.primaryEmailAddress?.emailAddress,
                displayName: user?.fullName,
                role: 'DISTRIBUTOR',
            });
        })();

    const asset = await db.query.campaignContentAssets.findFirst({
        where: eq(campaignContentAssets.mediaRef, ref),
    });

    if (!asset) {
        return NextResponse.json({ error: 'Campaign asset not found.' }, { status: 404 });
    }

    const campaign = await db.query.campaigns.findFirst({
        where: eq(campaigns.id, asset.campaignId),
    });

    if (!campaign) {
        return NextResponse.json({ error: 'Campaign not found.' }, { status: 404 });
    }

    if (viewer.id !== campaign.ownerUserId && campaign.status !== 'ACTIVE') {
        const participant = await db.query.campaignParticipants.findFirst({
            where: and(
                eq(campaignParticipants.campaignId, campaign.id),
                eq(campaignParticipants.distributorUserId, viewer.id),
            ),
        });

        if (!participant) {
            return NextResponse.json({ error: 'You do not have access to this media asset.' }, { status: 403 });
        }
    }

    const upstream = await createGoogleDriveDownloadRequest({
        ownerUserId: asset.ownerUserId,
        driveFileId: asset.driveFileId,
        range: request.headers.get('range'),
    });

    if (!upstream.ok || !upstream.body) {
        const message = await upstream.text();
        return NextResponse.json(
            { error: message || 'Failed to stream Google Drive file.' },
            { status: upstream.status || 502 },
        );
    }

    const headers = new Headers();
    for (const headerName of PASSTHROUGH_HEADERS) {
        const value = upstream.headers.get(headerName);
        if (value) {
            headers.set(headerName, value);
        }
    }

    if (!headers.has('content-type')) {
        headers.set('content-type', asset.mimeType || 'application/octet-stream');
    }

    if (!headers.has('content-disposition')) {
        headers.set('content-disposition', `inline; filename="${encodeURIComponent(asset.fileName)}"`);
    }

    return new NextResponse(upstream.body, {
        status: upstream.status,
        headers,
    });
}
