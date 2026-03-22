import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import {
    completeGoogleDriveOAuth,
    deserializeState,
} from '@/server/google-drive/service';
import { upsertAuthedUser } from '@/server/repositories/platform-repository';

const GOOGLE_DRIVE_STATE_COOKIE = 'socialupp_google_drive_oauth_nonce';

function withStatusParam(target: string, status: 'connected' | 'error', message?: string) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:9002';
    const url = new URL(target, baseUrl);
    url.searchParams.set('drive', status);
    if (message) {
        url.searchParams.set('driveMessage', message);
    }
    return url;
}

async function readCallbackParams(request: NextRequest) {
    const queryCode = request.nextUrl.searchParams.get('code');
    const queryState = request.nextUrl.searchParams.get('state');
    const queryError = request.nextUrl.searchParams.get('error');

    if (queryCode || queryState || queryError || request.method === 'GET') {
        return {
            code: queryCode,
            state: queryState,
            oauthError: queryError,
        };
    }

    try {
        const formData = await request.formData();
        return {
            code: String(formData.get('code') ?? ''),
            state: String(formData.get('state') ?? ''),
            oauthError: String(formData.get('error') ?? ''),
        };
    } catch {
        return {
            code: queryCode,
            state: queryState,
            oauthError: queryError,
        };
    }
}

async function handleGoogleDriveOauthCallback(request: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { code, state, oauthError } = await readCallbackParams(request);
    const nonceCookie = request.cookies.get(GOOGLE_DRIVE_STATE_COOKIE)?.value;

    let returnTo = '/owner/campaigns/new';

    try {
        if (oauthError) {
            throw new Error(`Google Drive authorization failed: ${oauthError}`);
        }

        if (!code || !state) {
            throw new Error('Missing Google Drive OAuth callback parameters.');
        }

        const parsedState = deserializeState(state);
        returnTo = parsedState.returnTo;

        if (!nonceCookie || nonceCookie !== parsedState.nonce) {
            throw new Error('Google Drive OAuth state mismatch. Please try again.');
        }

        const user = await currentUser();
        const owner = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
            role: 'OWNER',
        });

        await completeGoogleDriveOAuth({
            userId: owner.id,
            code,
        });

        const response = NextResponse.redirect(withStatusParam(returnTo, 'connected'));
        response.cookies.delete(GOOGLE_DRIVE_STATE_COOKIE);
        return response;
    } catch (error) {
        const response = NextResponse.redirect(
            withStatusParam(
                returnTo,
                'error',
                error instanceof Error ? error.message : 'Google Drive connection failed.',
            ),
        );
        response.cookies.delete(GOOGLE_DRIVE_STATE_COOKIE);
        return response;
    }
}

export const GET = handleGoogleDriveOauthCallback;
export const POST = handleGoogleDriveOauthCallback;
