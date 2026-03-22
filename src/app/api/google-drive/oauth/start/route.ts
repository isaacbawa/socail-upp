import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { buildGoogleDriveAuthorizationUrl, createGoogleDriveOauthState } from '@/server/google-drive/service';

const GOOGLE_DRIVE_STATE_COOKIE = 'socialupp_google_drive_oauth_nonce';

export async function GET(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const returnTo = request.nextUrl.searchParams.get('returnTo') || '/owner/campaigns/new';
    const statePayload = createGoogleDriveOauthState(returnTo);
    const redirectUrl = buildGoogleDriveAuthorizationUrl({ state: statePayload.state });

    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set({
        name: GOOGLE_DRIVE_STATE_COOKIE,
        value: statePayload.nonce,
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 10,
    });

    return response;
}
