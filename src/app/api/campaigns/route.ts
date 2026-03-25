import { NextRequest, NextResponse } from 'next/server';
import { createCampaignSchema } from '@/lib/validation';
import { auth, currentUser } from '@clerk/nextjs/server';
import {
    createCampaign,
    findAuthedUserByClerkId,
    listCampaignFeedPage,
    upsertAuthedUser,
} from '@/server/repositories/platform-repository';
import { isMissingSchemaError } from '@/server/db/errors';
import { DISTRIBUTOR_PAYOUT, PRICING_TIERS, calculateCampaignTotalGHS } from '@/lib/pricing';

export async function GET(request: NextRequest) {
    try {
        const { userId } = await auth();
        const status = request.nextUrl.searchParams.get('status') as
            | 'DRAFT'
            | 'PAID'
            | 'ACTIVE'
            | 'COMPLETED'
            | null;
        const rawLimit = Number(request.nextUrl.searchParams.get('limit') ?? '18');
        const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 18;
        const cursor = request.nextUrl.searchParams.get('cursor');
        const personalize = request.nextUrl.searchParams.get('personalize') !== '0';

        if (!userId && status && status !== 'ACTIVE') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const effectiveStatus = !userId ? 'ACTIVE' : status ?? undefined;
        const [cursorCreatedAt, cursorId] = cursor?.split('|') ?? [];

        const viewer = userId && personalize
            ? await findAuthedUserByClerkId(userId)
            : null;

        const feedPage = await listCampaignFeedPage({
            status: effectiveStatus,
            viewerUserId: viewer?.id,
            limit,
            cursor: cursorCreatedAt && cursorId
                ? {
                    createdAt: cursorCreatedAt,
                    id: cursorId,
                }
                : undefined,
        });

        return NextResponse.json({
            data: feedPage.campaigns,
            page: {
                hasMore: feedPage.hasMore,
                nextCursor: feedPage.nextCursor,
            },
            recommendation: feedPage.recommendation,
            personalization: feedPage.recommendation,
        });
    } catch (error) {
        if (isMissingSchemaError(error)) {
            console.warn('[api/campaigns] Database schema is out of date. Returning non-retrying feed payload.');
            return NextResponse.json({
                error: 'Database schema is not initialized or is out of date. Run migrations and retry.',
                data: [],
                page: {
                    hasMore: false,
                    nextCursor: null,
                },
                recommendation: {
                    modelVersion: 'campaign-feed-ranker-v2.3',
                    enabled: false,
                    profile: null,
                    scores: {},
                    reasons: {},
                    confidence: {},
                },
                personalization: {
                    modelVersion: 'campaign-feed-ranker-v2.3',
                    enabled: false,
                    profile: null,
                    scores: {},
                    reasons: {},
                    confidence: {},
                },
            }, { status: 503 });
        }

        throw error;
    }
}

export async function POST(request: NextRequest) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await request.json();
        const parsed = createCampaignSchema.safeParse(payload);

        if (!parsed.success) {
            return NextResponse.json(
                { error: 'Invalid campaign payload', details: parsed.error.flatten() },
                { status: 400 },
            );
        }

        const user = await currentUser();
        const owner = await upsertAuthedUser({
            clerkUserId: userId,
            email: user?.primaryEmailAddress?.emailAddress,
            displayName: user?.fullName,
            role: 'OWNER',
        });

        const tierConfig = PRICING_TIERS[parsed.data.pricingTier];
        const sanitizedPayoutRatePerThousandViews = Math.max(
            DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS,
            parsed.data.payoutRatePerThousandViews,
        );

        const enforcedInput = {
            ...parsed.data,
            maxDistributors: tierConfig.maxCreators,
            durationDays: tierConfig.durationDays,
            feeAmount: calculateCampaignTotalGHS(parsed.data.pricingTier, parsed.data.selectedAddOns),
            currency: 'GHS' as const,
            payoutRatePerThousandViews: sanitizedPayoutRatePerThousandViews,
        };

        const campaign = await createCampaign(owner.id, enforcedInput);

        return NextResponse.json({ data: campaign }, { status: 201 });
    } catch (error) {
        if (isMissingSchemaError(error)) {
            return NextResponse.json(
                { error: 'Database schema is not initialized. Run migrations and retry.' },
                { status: 503 },
            );
        }

        const connectionErrorCode =
            typeof error === 'object' && error !== null && 'code' in error
                ? String((error as { code?: unknown }).code)
                : null;

        if (connectionErrorCode === 'ECONNREFUSED') {
            return NextResponse.json(
                { error: 'Unable to connect to a required service. Check Redis/DB connection settings and retry.' },
                { status: 503 },
            );
        }

        console.error('[api/campaigns] Failed to create campaign:', error);
        return NextResponse.json(
            { error: 'Failed to create campaign.' },
            { status: 500 },
        );
    }
}
