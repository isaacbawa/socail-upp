import { and, desc, eq, inArray, lt, or, sql } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { hasPostgresErrorCode } from '@/server/db/errors';
import {
    attributionRecords,
    campaignParticipants,
    campaignContentAssets,
    campaignRules,
    campaigns,
    clipAssets,
    distributorEarnings,
    paymentEvents,
    payments,
    submissionMetrics,
    submissions,
    users,
} from '@/server/db/schema';
import { CreateCampaignInput, CreateClipInput, SubmitPostInput } from '@/lib/validation';
import { generateId } from '@/server/auth';
import { isPlatformAdminEmail } from '@/server/auth/admin';
import { isQueueEnabled } from '@/server/queue/runtime';

function toIso(date: Date | null): string | null {
    return date ? date.toISOString() : null;
}

type CampaignStatus = 'DRAFT' | 'PAID' | 'ACTIVE' | 'COMPLETED';
type Platform = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';
type RecommendationReasonCode =
    | 'PLATFORM_AFFINITY'
    | 'STYLE_FIT'
    | 'HIGH_PAYOUT'
    | 'LOW_COMPETITION'
    | 'TRENDING'
    | 'FRESH'
    | 'ENDING_SOON'
    | 'EXPLORATION';

type CampaignRow = {
    id: string;
    ownerUserId: string;
    title: string;
    description: string;
    contentInputType: 'UPLOAD' | 'EXTERNAL_LINK';
    contentUrl: string;
    maxDistributors: number;
    joinedDistributors: number;
    durationDays: number;
    feeAmount: number;
    currency: string;
    storageFolderId?: string | null;
    storageFolderName?: string | null;
    pricingTier: 'TIER_1' | 'TIER_2' | 'TIER_3';
    selectedAddOns: Array<'LIGHT_BOOST' | 'MEDIUM_BOOST' | 'AGGRESSIVE_BOOST'>;
    payoutRatePerThousandViews: number;
    status: CampaignStatus;
    createdAt: Date;
    startsAt: Date | null;
    endsAt: Date | null;
    rules: {
        clipOnly: boolean;
        captionsAllowed: boolean;
        voiceoverAllowed: boolean;
        overlayTextAllowed: boolean;
        reactionAllowed: boolean;
        allowedPlatforms: Platform[];
    };
};

let campaignStorageColumnsSupported: boolean | null = null;

function buildCampaignSelect(includeStorageColumns: boolean) {
    return {
        id: campaigns.id,
        ownerUserId: campaigns.ownerUserId,
        title: campaigns.title,
        description: campaigns.description,
        contentInputType: campaigns.contentInputType,
        contentUrl: campaigns.contentUrl,
        maxDistributors: campaigns.maxDistributors,
        joinedDistributors: campaigns.joinedDistributors,
        durationDays: campaigns.durationDays,
        feeAmount: campaigns.feeAmount,
        currency: campaigns.currency,
        ...(includeStorageColumns
            ? {
                storageFolderId: campaigns.storageFolderId,
                storageFolderName: campaigns.storageFolderName,
            }
            : {}),
        pricingTier: campaigns.pricingTier,
        selectedAddOns: campaigns.selectedAddOns,
        payoutRatePerThousandViews: campaigns.payoutRatePerThousandViews,
        status: campaigns.status,
        createdAt: campaigns.createdAt,
        startsAt: campaigns.startsAt,
        endsAt: campaigns.endsAt,
        rules: {
            clipOnly: campaignRules.clipOnly,
            captionsAllowed: campaignRules.captionsAllowed,
            voiceoverAllowed: campaignRules.voiceoverAllowed,
            overlayTextAllowed: campaignRules.overlayTextAllowed,
            reactionAllowed: campaignRules.reactionAllowed,
            allowedPlatforms: campaignRules.allowedPlatforms,
        },
    };
}

function normalizeCampaignRows(rows: CampaignRow[]): CampaignRow[] {
    return rows.map((row) => ({
        ...row,
        storageFolderId: row.storageFolderId ?? null,
        storageFolderName: row.storageFolderName ?? null,
    }));
}

function isMissingStorageColumnError(error: unknown): boolean {
    return hasPostgresErrorCode(error, '42703');
}

type CampaignContentAssetRow = typeof campaignContentAssets.$inferSelect;

type DistributorPerformanceProfile = {
    totalSubmissions: number;
    avgViews: number;
    payoutRate: number;
    platformViewStrength: Record<Platform, number>;
    platformAffinity: Record<Platform, number>;
    creativeStyle: {
        voiceoverRate: number;
        reactionRate: number;
        textOverlayRate: number;
        captionsRate: number;
    };
};

type CampaignPerformanceSnapshot = {
    submissionsCount: number;
    totalViews: number;
    avgViews: number;
    payoutRate: number;
};

type RecommendationFactorBreakdown = {
    platformAffinity: number;
    styleFit: number;
    performanceFit: number;
    campaignMomentum: number;
    economics: number;
    freshness: number;
    urgency: number;
    saturationPenalty: number;
    explorationBoost: number;
};

type RecommendationResult = {
    score: number;
    confidence: number;
    reasons: RecommendationReasonCode[];
    factors: RecommendationFactorBreakdown;
};

function mapCampaignRow(row: CampaignRow) {
    return {
        id: row.id,
        ownerId: row.ownerUserId,
        title: row.title,
        description: row.description,
        contentInputType: row.contentInputType,
        contentUrl: row.contentUrl,
        contentAssets: undefined,
        maxDistributors: row.maxDistributors,
        joinedDistributors: row.joinedDistributors,
        durationDays: row.durationDays,
        feeAmount: row.feeAmount,
        currency: row.currency as 'USD' | 'NGN' | 'GHS',
        storageFolderId: row.storageFolderId ?? null,
        storageFolderName: row.storageFolderName ?? null,
        pricingTier: row.pricingTier,
        selectedAddOns: row.selectedAddOns,
        payoutRatePerThousandViews: row.payoutRatePerThousandViews,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        startsAt: toIso(row.startsAt),
        endsAt: toIso(row.endsAt),
        rules: {
            clipOnly: row.rules.clipOnly,
            captionsAllowed: row.rules.captionsAllowed,
            voiceoverAllowed: row.rules.voiceoverAllowed,
            overlayTextAllowed: row.rules.overlayTextAllowed,
            reactionAllowed: row.rules.reactionAllowed,
            allowedPlatforms: row.rules.allowedPlatforms,
        },
    };
}

function mapCampaignContentAsset(asset: CampaignContentAssetRow) {
    return {
        id: asset.id,
        mediaRef: asset.mediaRef,
        driveFileId: asset.driveFileId,
        driveFolderId: asset.driveFolderId,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes ?? 0,
        webViewLink: asset.webViewLink,
        webContentLink: asset.webContentLink,
        createdAt: asset.createdAt.toISOString(),
    };
}

async function attachCampaignContentAssets<T extends ReturnType<typeof mapCampaignRow>>(
    campaignsToAttach: T[],
) {
    const campaignIds = campaignsToAttach.map((campaign) => campaign.id);
    if (campaignIds.length === 0) {
        return campaignsToAttach;
    }

    const assets = await db
        .select()
        .from(campaignContentAssets)
        .where(inArray(campaignContentAssets.campaignId, campaignIds))
        .orderBy(desc(campaignContentAssets.createdAt), desc(campaignContentAssets.id));

    const assetsByCampaignId = new Map<string, ReturnType<typeof mapCampaignContentAsset>[]>();
    for (const asset of assets) {
        const current = assetsByCampaignId.get(asset.campaignId) ?? [];
        current.push(mapCampaignContentAsset(asset));
        assetsByCampaignId.set(asset.campaignId, current);
    }

    return campaignsToAttach.map((campaign) => ({
        ...campaign,
        contentAssets: assetsByCampaignId.get(campaign.id) ?? [],
    }));
}

function calcDaysLeft(endsAtIso: string | null, fallbackDurationDays: number) {
    if (!endsAtIso) return fallbackDurationDays;
    const end = new Date(endsAtIso);
    if (Number.isNaN(end.getTime())) return fallbackDurationDays;
    return Math.max(0, Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
}

function clamp(value: number, min = 0, max = 1) {
    return Math.min(max, Math.max(min, value));
}

function calcRecommendation(
    campaign: ReturnType<typeof mapCampaignRow>,
    profile: DistributorPerformanceProfile | null,
    performance: CampaignPerformanceSnapshot,
): RecommendationResult {
    const daysLeft = calcDaysLeft(campaign.endsAt, campaign.durationDays);
    const fillRatio = campaign.joinedDistributors / Math.max(1, campaign.maxDistributors);
    const remainingSpots = Math.max(0, campaign.maxDistributors - campaign.joinedDistributors);
    const rewardPerSpot = campaign.feeAmount / Math.max(1, campaign.maxDistributors);
    const ageHours = Math.max(0, (Date.now() - new Date(campaign.createdAt).getTime()) / (1000 * 60 * 60));

    const profileAwarePlatformAffinity = profile
        ? campaign.rules.allowedPlatforms.reduce((best, platform) => {
            return Math.max(best, profile.platformAffinity[platform] ?? 0);
        }, 0)
        : 0.45;

    const profileAwareStyleFit = profile
        ? (
            (campaign.rules.voiceoverAllowed ? profile.creativeStyle.voiceoverRate : 1 - profile.creativeStyle.voiceoverRate) +
            (campaign.rules.reactionAllowed ? profile.creativeStyle.reactionRate : 1 - profile.creativeStyle.reactionRate) +
            (campaign.rules.overlayTextAllowed ? profile.creativeStyle.textOverlayRate : 1 - profile.creativeStyle.textOverlayRate) +
            (campaign.rules.captionsAllowed ? profile.creativeStyle.captionsRate : 1 - profile.creativeStyle.captionsRate)
        ) / 4
        : 0.5;

    const profilePerformanceFit = profile
        ? clamp((profile.avgViews / 15000) * 0.65 + profile.payoutRate * 0.35)
        : 0.45;

    const campaignMomentum = clamp(
        (Math.log10(1 + performance.totalViews) / 6) * 0.65 +
        (clamp(performance.submissionsCount / 35) * 0.35),
    );

    const economics = clamp(
        (Math.log10(1 + rewardPerSpot) / 5.4) * 0.6 +
        (remainingSpots / Math.max(1, campaign.maxDistributors)) * 0.4,
    );

    const freshness = clamp(Math.exp(-ageHours / 120));
    const urgency = clamp((10 - daysLeft) / 10);
    const saturationPenalty = clamp(fillRatio > 0.9 ? (fillRatio - 0.9) / 0.1 : 0);
    const explorationBoost = clamp(performance.submissionsCount <= 2 ? 0.25 : 0.02);

    const factors: RecommendationFactorBreakdown = {
        platformAffinity: profileAwarePlatformAffinity,
        styleFit: profileAwareStyleFit,
        performanceFit: profilePerformanceFit,
        campaignMomentum,
        economics,
        freshness,
        urgency,
        saturationPenalty,
        explorationBoost,
    };

    const weightedScore =
        factors.platformAffinity * 0.2 +
        factors.styleFit * 0.1 +
        factors.performanceFit * 0.1 +
        factors.campaignMomentum * 0.2 +
        factors.economics * 0.18 +
        factors.freshness * 0.1 +
        factors.urgency * 0.07 +
        factors.explorationBoost * 0.05 -
        factors.saturationPenalty * 0.2;

    const confidence = clamp(
        profile
            ? Math.min(1, profile.totalSubmissions / 24) * 0.75 + Math.min(1, performance.submissionsCount / 20) * 0.25
            : Math.min(1, performance.submissionsCount / 20) * 0.55,
    );

    const reasons: RecommendationReasonCode[] = [];
    if (factors.platformAffinity >= 0.65) reasons.push('PLATFORM_AFFINITY');
    if (factors.styleFit >= 0.7) reasons.push('STYLE_FIT');
    if (economics >= 0.68 && rewardPerSpot > 0) reasons.push('HIGH_PAYOUT');
    if (fillRatio <= 0.45) reasons.push('LOW_COMPETITION');
    if (campaignMomentum >= 0.65) reasons.push('TRENDING');
    if (freshness >= 0.72) reasons.push('FRESH');
    if (daysLeft <= 3) reasons.push('ENDING_SOON');
    if (explorationBoost >= 0.2) reasons.push('EXPLORATION');

    return {
        score: Math.round(clamp(weightedScore, 0, 1) * 10000) / 100,
        confidence: Math.round(confidence * 100) / 100,
        reasons,
        factors,
    };
}

async function getDistributorPerformanceProfile(distributorUserId: string): Promise<DistributorPerformanceProfile | null> {
    const totals = await db
        .select({
            totalSubmissions: sql<number>`count(*)`,
            avgViews: sql<number>`coalesce(avg(${attributionRecords.latestViews}), 0)`,
            payoutRate: sql<number>`coalesce(avg(case when ${attributionRecords.payoutEligible} then 1 else 0 end), 0)`,
        })
        .from(submissions)
        .leftJoin(attributionRecords, eq(attributionRecords.submissionId, submissions.id))
        .where(eq(submissions.distributorUserId, distributorUserId));

    const totalsRow = totals[0];
    const totalSubmissions = Number(totalsRow?.totalSubmissions ?? 0);
    if (totalSubmissions === 0) {
        return null;
    }

    const platformRows = await db
        .select({
            platform: submissions.platform,
            avgViews: sql<number>`coalesce(avg(${attributionRecords.latestViews}), 0)`,
        })
        .from(submissions)
        .leftJoin(attributionRecords, eq(attributionRecords.submissionId, submissions.id))
        .where(eq(submissions.distributorUserId, distributorUserId))
        .groupBy(submissions.platform);

    const platformViewStrength: Record<Platform, number> = {
        TIKTOK: 0,
        INSTAGRAM: 0,
        YOUTUBE_SHORTS: 0,
        FACEBOOK: 0,
    };

    for (const row of platformRows) {
        platformViewStrength[row.platform as Platform] = Number(row.avgViews ?? 0);
    }

    const clipStyle = await db
        .select({
            voiceoverRate: sql<number>`coalesce(avg(case when ${clipAssets.hasVoiceover} then 1 else 0 end), 0)`,
            reactionRate: sql<number>`coalesce(avg(case when ${clipAssets.hasReactionOverlay} then 1 else 0 end), 0)`,
            textOverlayRate: sql<number>`coalesce(avg(case when ${clipAssets.hasTextOverlay} then 1 else 0 end), 0)`,
            captionsRate: sql<number>`coalesce(avg(case when jsonb_array_length(${clipAssets.captions}) > 0 then 1 else 0 end), 0)`,
        })
        .from(clipAssets)
        .where(eq(clipAssets.distributorUserId, distributorUserId));

    const platformAffinity: Record<Platform, number> = {
        TIKTOK: 0.35,
        INSTAGRAM: 0.35,
        YOUTUBE_SHORTS: 0.35,
        FACEBOOK: 0.35,
    };

    const maxPlatformViews = Math.max(1, ...Object.values(platformViewStrength));
    for (const platform of Object.keys(platformAffinity) as Platform[]) {
        const relativeViews = platformViewStrength[platform] / maxPlatformViews;
        platformAffinity[platform] = clamp(0.3 + relativeViews * 0.7);
    }

    const styleRow = clipStyle[0];

    return {
        totalSubmissions,
        avgViews: Number(totalsRow?.avgViews ?? 0),
        payoutRate: Number(totalsRow?.payoutRate ?? 0),
        platformViewStrength,
        platformAffinity,
        creativeStyle: {
            voiceoverRate: Number(styleRow?.voiceoverRate ?? 0),
            reactionRate: Number(styleRow?.reactionRate ?? 0),
            textOverlayRate: Number(styleRow?.textOverlayRate ?? 0),
            captionsRate: Number(styleRow?.captionsRate ?? 0),
        },
    };
}

async function getCampaignPerformanceSnapshots(campaignIds: string[]) {
    if (campaignIds.length === 0) {
        return new Map<string, CampaignPerformanceSnapshot>();
    }

    const rows = await db
        .select({
            campaignId: submissions.campaignId,
            submissionsCount: sql<number>`count(*)`,
            totalViews: sql<number>`coalesce(sum(${attributionRecords.latestViews}), 0)`,
            avgViews: sql<number>`coalesce(avg(${attributionRecords.latestViews}), 0)`,
            payoutRate: sql<number>`coalesce(avg(case when ${attributionRecords.payoutEligible} then 1 else 0 end), 0)`,
        })
        .from(submissions)
        .leftJoin(attributionRecords, eq(attributionRecords.submissionId, submissions.id))
        .where(inArray(submissions.campaignId, campaignIds))
        .groupBy(submissions.campaignId);

    const map = new Map<string, CampaignPerformanceSnapshot>();
    for (const row of rows) {
        map.set(row.campaignId, {
            submissionsCount: Number(row.submissionsCount ?? 0),
            totalViews: Number(row.totalViews ?? 0),
            avgViews: Number(row.avgViews ?? 0),
            payoutRate: Number(row.payoutRate ?? 0),
        });
    }

    return map;
}

export async function findAuthedUserByClerkId(clerkUserId: string) {
    const user = await db.query.users.findFirst({ where: eq(users.clerkUserId, clerkUserId) });
    if (!user) return null;
    return {
        id: user.id,
        role: user.role,
    };
}

export async function upsertAuthedUser(input: {
    clerkUserId: string;
    email?: string | null;
    displayName?: string | null;
    role?: 'OWNER' | 'DISTRIBUTOR' | 'ADMIN';
}): Promise<{ id: string; role: 'OWNER' | 'DISTRIBUTOR' | 'ADMIN' }> {
    const resolvedRole: 'OWNER' | 'DISTRIBUTOR' | 'ADMIN' = isPlatformAdminEmail(input.email)
        ? 'ADMIN'
        : (input.role ?? 'DISTRIBUTOR');

    const existing = await db.query.users.findFirst({
        where: eq(users.clerkUserId, input.clerkUserId),
    });

    if (existing) {
        const nextRole = isPlatformAdminEmail(input.email) ? 'ADMIN' : (input.role ?? existing.role);
        const nextEmail = input.email ?? existing.email;
        const nextDisplayName = input.displayName ?? existing.displayName;

        if (
            existing.role !== nextRole ||
            existing.email !== nextEmail ||
            existing.displayName !== nextDisplayName
        ) {
            await db
                .update(users)
                .set({
                    role: nextRole,
                    email: nextEmail,
                    displayName: nextDisplayName,
                    updatedAt: new Date(),
                })
                .where(eq(users.id, existing.id));

            return { id: existing.id, role: nextRole };
        }

        return { id: existing.id, role: existing.role };
    }

    const id = generateId('usr');
    const role = resolvedRole;

    await db.insert(users).values({
        id,
        clerkUserId: input.clerkUserId,
        role,
        email: input.email ?? null,
        displayName: input.displayName ?? null,
    });

    return { id, role };
}

export async function listCampaigns(status?: CampaignStatus) {
    const whereClause = status ? eq(campaigns.status, status) : undefined;
    const includeStorageColumns = campaignStorageColumnsSupported !== false;

    try {
        const rows = await db
            .select(buildCampaignSelect(includeStorageColumns))
            .from(campaigns)
            .innerJoin(campaignRules, eq(campaignRules.campaignId, campaigns.id))
            .where(whereClause)
            .orderBy(desc(campaigns.createdAt), desc(campaigns.id));

        if (includeStorageColumns) {
            campaignStorageColumnsSupported = true;
        }

        return attachCampaignContentAssets(normalizeCampaignRows(rows as CampaignRow[]).map(mapCampaignRow));
    } catch (error) {
        if (!includeStorageColumns || !isMissingStorageColumnError(error)) {
            throw error;
        }

        campaignStorageColumnsSupported = false;

        const rows = await db
            .select(buildCampaignSelect(false))
            .from(campaigns)
            .innerJoin(campaignRules, eq(campaignRules.campaignId, campaigns.id))
            .where(whereClause)
            .orderBy(desc(campaigns.createdAt), desc(campaigns.id));

        return attachCampaignContentAssets(normalizeCampaignRows(rows as CampaignRow[]).map(mapCampaignRow));
    }
}

export async function listCampaignFeedPage(input: {
    status?: CampaignStatus;
    viewerUserId?: string;
    limit?: number;
    cursor?: {
        createdAt: string;
        id: string;
    };
}) {
    const pageSize = Math.min(Math.max(input.limit ?? 18, 1), 50);

    const cursorDate = input.cursor?.createdAt ? new Date(input.cursor.createdAt) : null;
    const cursorClause =
        cursorDate && !Number.isNaN(cursorDate.getTime()) && input.cursor?.id
            ? or(
                lt(campaigns.createdAt, cursorDate),
                and(eq(campaigns.createdAt, cursorDate), lt(campaigns.id, input.cursor.id)),
            )
            : undefined;

    let whereClause = input.status ? eq(campaigns.status, input.status) : undefined;
    if (cursorClause) {
        whereClause = whereClause ? and(whereClause, cursorClause) : cursorClause;
    }

    const includeStorageColumns = campaignStorageColumnsSupported !== false;

    let rows: CampaignRow[];
    try {
        rows = await db
            .select(buildCampaignSelect(includeStorageColumns))
            .from(campaigns)
            .innerJoin(campaignRules, eq(campaignRules.campaignId, campaigns.id))
            .where(whereClause)
            .orderBy(desc(campaigns.createdAt), desc(campaigns.id))
            .limit(pageSize + 1) as CampaignRow[];

        if (includeStorageColumns) {
            campaignStorageColumnsSupported = true;
        }
    } catch (error) {
        if (!includeStorageColumns || !isMissingStorageColumnError(error)) {
            throw error;
        }

        campaignStorageColumnsSupported = false;

        rows = await db
            .select(buildCampaignSelect(false))
            .from(campaigns)
            .innerJoin(campaignRules, eq(campaignRules.campaignId, campaigns.id))
            .where(whereClause)
            .orderBy(desc(campaigns.createdAt), desc(campaigns.id))
            .limit(pageSize + 1) as CampaignRow[];
    }

    rows = normalizeCampaignRows(rows);

    const hasMore = rows.length > pageSize;
    const pageRows = hasMore ? rows.slice(0, pageSize) : rows;
    const mapped = await attachCampaignContentAssets(pageRows.map(mapCampaignRow));

    const profile = input.viewerUserId
        ? await getDistributorPerformanceProfile(input.viewerUserId)
        : null;

    const campaignPerformanceMap = await getCampaignPerformanceSnapshots(mapped.map((campaign) => campaign.id));

    const recommendationsById = Object.fromEntries(
        mapped.map((campaign) => {
            const performance = campaignPerformanceMap.get(campaign.id) ?? {
                submissionsCount: 0,
                totalViews: 0,
                avgViews: 0,
                payoutRate: 0,
            };

            return [campaign.id, calcRecommendation(campaign, profile, performance)];
        }),
    );

    const recommendationScores = Object.fromEntries(
        Object.entries(recommendationsById).map(([campaignId, recommendation]) => [campaignId, recommendation.score]),
    );

    const recommendationReasons = Object.fromEntries(
        Object.entries(recommendationsById).map(([campaignId, recommendation]) => [campaignId, recommendation.reasons]),
    );

    const recommendationConfidence = Object.fromEntries(
        Object.entries(recommendationsById).map(([campaignId, recommendation]) => [campaignId, recommendation.confidence]),
    );

    const tail = pageRows[pageRows.length - 1];
    const nextCursor = hasMore && tail
        ? `${tail.createdAt.toISOString()}|${tail.id}`
        : null;

    return {
        campaigns: mapped,
        hasMore,
        nextCursor,
        recommendation: {
            modelVersion: 'campaign-feed-ranker-v2.3',
            enabled: Boolean(profile),
            profile: profile
                ? {
                    totalSubmissions: profile.totalSubmissions,
                    avgViews: profile.avgViews,
                    payoutRate: profile.payoutRate,
                }
                : null,
            scores: recommendationScores,
            reasons: recommendationReasons,
            confidence: recommendationConfidence,
        },
    };
}

export async function getCampaignById(campaignId: string) {
    const rows = await listCampaigns();
    return rows.find((campaign) => campaign.id === campaignId) ?? null;
}

export async function createCampaign(ownerUserId: string, input: CreateCampaignInput) {
    const campaignId = generateId('cmp');
    const resolvedContentUrl = input.contentInputType === 'UPLOAD'
        ? input.contentAssets[0]?.mediaRef ?? input.contentUrl
        : input.contentUrl;

    // Note: Neon HTTP driver doesn't support transactions, so we perform sequential inserts.
    // The campaign is created in DRAFT status, so there's minimal risk if any insert fails.

    // Insert campaign
    await db.insert(campaigns).values({
        id: campaignId,
        ownerUserId,
        title: input.title,
        description: input.description,
        contentInputType: input.contentInputType,
        contentUrl: resolvedContentUrl,
        maxDistributors: input.maxDistributors,
        durationDays: input.durationDays,
        feeAmount: Math.round(input.feeAmount * 100),
        currency: input.currency,
        status: 'DRAFT',
        storageFolderId: input.storageFolderId ?? null,
        storageFolderName: input.storageFolderName ?? null,
        pricingTier: input.pricingTier ?? 'TIER_1',
        selectedAddOns: input.selectedAddOns ?? [],
        payoutRatePerThousandViews: input.payoutRatePerThousandViews ?? 5,
    });

    // Insert campaign rules
    await db.insert(campaignRules).values({
        campaignId,
        clipOnly: input.rules.clipOnly,
        captionsAllowed: input.rules.captionsAllowed,
        voiceoverAllowed: input.rules.voiceoverAllowed,
        overlayTextAllowed: input.rules.overlayTextAllowed,
        reactionAllowed: input.rules.reactionAllowed,
        allowedPlatforms: input.rules.allowedPlatforms,
    });

    // Insert campaign content assets if provided
    if (input.contentInputType === 'UPLOAD' && input.contentAssets.length > 0) {
        await db.insert(campaignContentAssets).values(
            input.contentAssets.map((asset) => ({
                id: generateId('cas'),
                campaignId,
                ownerUserId,
                mediaRef: asset.mediaRef,
                driveFileId: asset.driveFileId,
                driveFolderId: asset.driveFolderId ?? null,
                fileName: asset.name,
                mimeType: asset.type,
                sizeBytes: asset.size,
                webViewLink: asset.webViewLink ?? null,
                webContentLink: asset.webContentLink ?? null,
                createdAt: new Date(),
            })),
        );
    }

    return getCampaignById(campaignId);
}

export async function activateCampaignIfPaid(campaignId: string) {
    const campaign = await db.query.campaigns.findFirst({
        where: eq(campaigns.id, campaignId),
    });
    if (!campaign) {
        throw new Error('Campaign not found.');
    }

    // In development (QUEUE_ENABLED=0), skip payment requirement to allow testing
    const isDevMode = !isQueueEnabled();

    if (!isDevMode) {
        // In production, require confirmed payment
        const paid = await db.query.payments.findFirst({
            where: and(eq(payments.campaignId, campaignId), eq(payments.status, 'CONFIRMED')),
        });

        if (!paid) {
            throw new Error('Campaign cannot be activated before confirmed payment.');
        }
    }

    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + campaign.durationDays);

    await db
        .update(campaigns)
        .set({
            status: 'ACTIVE',
            startsAt: start,
            endsAt: end,
        })
        .where(eq(campaigns.id, campaignId));

    return getCampaignById(campaignId);
}

export async function activateCampaignByAdmin(campaignId: string) {
    const campaign = await db.query.campaigns.findFirst({
        where: eq(campaigns.id, campaignId),
    });
    if (!campaign) {
        throw new Error('Campaign not found.');
    }

    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + campaign.durationDays);

    await db
        .update(campaigns)
        .set({
            status: 'ACTIVE',
            startsAt: start,
            endsAt: end,
        })
        .where(eq(campaigns.id, campaignId));

    return getCampaignById(campaignId);
}

export async function joinCampaign(campaignId: string, distributorUserId: string) {
    const campaign = await db.query.campaigns.findFirst({ where: eq(campaigns.id, campaignId) });
    if (!campaign) {
        throw new Error('Campaign not found.');
    }
    if (campaign.status !== 'ACTIVE') {
        throw new Error('Only active campaigns can be joined.');
    }
    if (campaign.joinedDistributors >= campaign.maxDistributors) {
        throw new Error('Campaign distributor limit reached.');
    }

    const existing = await db.query.campaignParticipants.findFirst({
        where: and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.distributorUserId, distributorUserId)),
    });

    if (existing) {
        return {
            id: existing.id,
            campaignId: existing.campaignId,
            distributorId: existing.distributorUserId,
            status: existing.status,
            joinedAt: existing.joinedAt.toISOString(),
            updatedAt: existing.updatedAt.toISOString(),
        };
    }

    const participantId = generateId('ptc');
    const now = new Date();

    // Note: Neon HTTP driver doesn't support transactions, so we perform sequential operations.
    // Insert participant first (this is the critical record)
    await db.insert(campaignParticipants).values({
        id: participantId,
        campaignId,
        distributorUserId,
        status: 'JOINED',
        joinedAt: now,
        updatedAt: now,
    });

    // Then increment the joined count
    await db
        .update(campaigns)
        .set({ joinedDistributors: campaign.joinedDistributors + 1 })
        .where(eq(campaigns.id, campaignId));

    return {
        id: participantId,
        campaignId,
        distributorId: distributorUserId,
        status: 'JOINED' as const,
        joinedAt: now.toISOString(),
        updatedAt: now.toISOString(),
    };
}

export async function createClip(campaignId: string, distributorUserId: string, input: CreateClipInput) {
    const campaign = await getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    const participant = await db.query.campaignParticipants.findFirst({
        where: and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.distributorUserId, distributorUserId)),
    });

    if (!participant) {
        throw new Error('Distributor must join campaign before creating clips.');
    }

    if (!campaign.rules.voiceoverAllowed && input.hasVoiceover) {
        throw new Error('Clip violates campaign voiceover rule.');
    }
    if (!campaign.rules.reactionAllowed && input.hasReactionOverlay) {
        throw new Error('Clip violates campaign reaction rule.');
    }
    if (!campaign.rules.overlayTextAllowed && input.hasTextOverlay) {
        throw new Error('Clip violates campaign overlay text rule.');
    }
    if (!campaign.rules.captionsAllowed && input.captions.length > 0) {
        throw new Error('Clip violates campaign captions rule.');
    }

    const clipId = generateId('clip');
    const now = new Date();

    await db.insert(clipAssets).values({
        id: clipId,
        campaignId,
        distributorUserId,
        sourceContentUrl: input.sourceContentUrl ?? campaign.contentUrl,
        clipUrl: input.clipUrl,
        durationSeconds: input.durationSeconds,
        hasVoiceover: input.hasVoiceover,
        hasReactionOverlay: input.hasReactionOverlay,
        hasTextOverlay: input.hasTextOverlay,
        captions: input.captions,
        compliancePassed: true,
        createdAt: now,
    });

    await db
        .update(campaignParticipants)
        .set({ status: 'CLIP_CREATED', updatedAt: now })
        .where(and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.distributorUserId, distributorUserId)));

    return {
        id: clipId,
        campaignId,
        distributorId: distributorUserId,
        sourceContentUrl: input.sourceContentUrl ?? campaign.contentUrl,
        clipUrl: input.clipUrl,
        ratio: '9:16' as const,
        durationSeconds: input.durationSeconds,
        hasVoiceover: input.hasVoiceover,
        hasReactionOverlay: input.hasReactionOverlay,
        hasTextOverlay: input.hasTextOverlay,
        captions: input.captions,
        compliancePassed: true,
        createdAt: now.toISOString(),
    };
}

export async function submitPost(campaignId: string, distributorUserId: string, input: SubmitPostInput) {
    const campaign = await getCampaignById(campaignId);
    if (!campaign) throw new Error('Campaign not found.');

    if (!campaign.rules.allowedPlatforms.includes(input.platform)) {
        throw new Error('Selected platform is not allowed by campaign rules.');
    }

    const clip = await db.query.clipAssets.findFirst({
        where: and(eq(clipAssets.id, input.clipAssetId), eq(clipAssets.campaignId, campaignId), eq(clipAssets.distributorUserId, distributorUserId)),
    });

    if (!clip) {
        throw new Error('Clip asset is invalid for this campaign/distributor.');
    }

    const submissionId = generateId('sub');
    const metricId = generateId('met');
    const now = new Date();

    await db.insert(submissions).values({
        id: submissionId,
        campaignId,
        distributorUserId,
        clipAssetId: input.clipAssetId,
        platform: input.platform,
        postUrl: input.postUrl,
        status: 'VALIDATED',
        trackingNextRunAt: now,
        trackingLastRunAt: null,
        submittedAt: now,
    });

    await db.insert(submissionMetrics).values({
        id: metricId,
        submissionId,
        capturedAt: now,
        views: 0,
        likes: 0,
        comments: 0,
    });

    await db
        .update(campaignParticipants)
        .set({ status: 'SUBMITTED', updatedAt: now })
        .where(and(eq(campaignParticipants.campaignId, campaignId), eq(campaignParticipants.distributorUserId, distributorUserId)));

    return {
        id: submissionId,
        campaignId,
        distributorId: distributorUserId,
        clipAssetId: input.clipAssetId,
        platform: input.platform,
        postUrl: input.postUrl,
        status: 'VALIDATED' as const,
        submittedAt: now.toISOString(),
    };
}

export async function recordMetrics(submissionId: string, views: number, likes: number | null, comments: number | null) {
    const submission = await db.query.submissions.findFirst({ where: eq(submissions.id, submissionId) });
    if (!submission) {
        throw new Error('Submission not found.');
    }

    // Get campaign to fetch payout rate
    const campaign = await db.query.campaigns.findFirst({ where: eq(campaigns.id, submission.campaignId) });
    if (!campaign) {
        throw new Error('Campaign not found.');
    }

    const metricId = generateId('met');
    const attrId = generateId('atr');
    const now = new Date();

    // Calculate payout: (views / 1000) * payoutRatePerThousandViews * 100 (to convert GHS to cents)
    const calculatedPayout = Math.floor((views / 1000) * campaign.payoutRatePerThousandViews * 100);

    await db.transaction(async (tx) => {
        await tx.insert(submissionMetrics).values({
            id: metricId,
            submissionId,
            capturedAt: now,
            views,
            likes,
            comments,
        });

        const existing = await tx.query.attributionRecords.findFirst({
            where: eq(attributionRecords.submissionId, submissionId),
        });

        if (existing) {
            await tx
                .update(attributionRecords)
                .set({
                    latestViews: views,
                    latestLikes: likes,
                    latestComments: comments,
                    payoutRatePerThousandViews: campaign.payoutRatePerThousandViews,
                    calculatedPayout,
                    payoutEligible: views > 0,
                    updatedAt: now,
                })
                .where(eq(attributionRecords.id, existing.id));
        } else {
            await tx.insert(attributionRecords).values({
                id: attrId,
                campaignId: submission.campaignId,
                distributorUserId: submission.distributorUserId,
                submissionId,
                latestViews: views,
                latestLikes: likes,
                latestComments: comments,
                payoutRatePerThousandViews: campaign.payoutRatePerThousandViews,
                calculatedPayout,
                payoutEligible: views > 0,
                updatedAt: now,
            });
        }

        // Update or create distributor earnings record
        const existingEarnings = await tx.query.distributorEarnings.findFirst({
            where: and(
                eq(distributorEarnings.distributorUserId, submission.distributorUserId),
                eq(distributorEarnings.campaignId, submission.campaignId),
            ),
        });

        if (existingEarnings) {
            await tx
                .update(distributorEarnings)
                .set({
                    totalViewsTracked: views,
                    totalEarnings: calculatedPayout,
                    updatedAt: now,
                })
                .where(eq(distributorEarnings.id, existingEarnings.id));
        } else {
            const earningsId = generateId('ern');
            await tx.insert(distributorEarnings).values({
                id: earningsId,
                distributorUserId: submission.distributorUserId,
                campaignId: submission.campaignId,
                totalViewsTracked: views,
                totalEarnings: calculatedPayout,
                payoutStatus: 'PENDING',
                updatedAt: now,
            });
        }
    });

    return {
        id: metricId,
        submissionId,
        capturedAt: now.toISOString(),
        views,
        likes,
        comments,
        calculatedPayout: (calculatedPayout / 100).toFixed(2), // Return in GHS
    };
}

export async function campaignStats() {
    const activeCampaignsCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(campaigns)
        .where(eq(campaigns.status, 'ACTIVE'));

    const submissionsCount = await db.select({ count: sql<number>`count(*)` }).from(submissions);

    const latestViewsTotal = await db
        .select({ total: sql<number>`coalesce(sum(${attributionRecords.latestViews}), 0)` })
        .from(attributionRecords);

    return {
        activeCampaigns: Number(activeCampaignsCount[0]?.count ?? 0),
        totalSubmissions: Number(submissionsCount[0]?.count ?? 0),
        totalViews: Number(latestViewsTotal[0]?.total ?? 0),
    };
}

export async function createPaymentRecord(input: {
    campaignId: string;
    ownerUserId: string;
    provider: 'STRIPE' | 'PAYSTACK';
    providerReference: string;
    amount: number;
    currency: 'USD' | 'NGN' | 'GHS';
    metadata: Record<string, unknown>;
}) {
    const paymentId = generateId('pay');

    await db.insert(payments).values({
        id: paymentId,
        campaignId: input.campaignId,
        ownerUserId: input.ownerUserId,
        provider: input.provider,
        providerReference: input.providerReference,
        amount: input.amount,
        currency: input.currency,
        status: 'PENDING',
        metadata: input.metadata,
    });

    return paymentId;
}

export async function markPaymentConfirmed(input: {
    provider: 'STRIPE' | 'PAYSTACK';
    providerReference: string;
    eventType: string;
    payload: Record<string, unknown>;
}) {
    const payment = await db.query.payments.findFirst({
        where: and(eq(payments.provider, input.provider), eq(payments.providerReference, input.providerReference)),
    });

    if (!payment) {
        throw new Error('Payment record not found.');
    }

    const eventId = generateId('pye');
    const now = new Date();

    await db.transaction(async (tx) => {
        await tx
            .update(payments)
            .set({ status: 'CONFIRMED', confirmedAt: now })
            .where(eq(payments.id, payment.id));

        await tx.insert(paymentEvents).values({
            id: eventId,
            paymentId: payment.id,
            provider: input.provider,
            eventType: input.eventType,
            payload: input.payload,
            receivedAt: now,
        });
    });

    await activateCampaignIfPaid(payment.campaignId);

    // Non-blocking queue enqueue for initial tracking sweep after campaign activation.
    if (isQueueEnabled()) {
        try {
            const { JOB_NAMES, trackingSchedulerQueue } = await import('@/server/queue/queues');
            await trackingSchedulerQueue.add(
                JOB_NAMES.TRACKING_SCHEDULER_TICK,
                {
                    trigger: 'PAYMENT_ACTIVATION',
                    requestedAt: new Date().toISOString(),
                },
                {
                    jobId: `schedule:payment-activation:${payment.campaignId}:${Math.floor(Date.now() / (1000 * 60))}`,
                },
            );
        } catch (error) {
            console.error('[tracking-scheduler] failed to enqueue payment activation tick', error);
        }
    }

    return payment;
}

// Distributor earnings functions
export async function getDistributorEarnings(distributorUserId: string) {
    const earnings = await db.query.distributorEarnings.findMany({
        where: eq(distributorEarnings.distributorUserId, distributorUserId),
    });

    return earnings.map((e) => ({
        id: e.id,
        campaignId: e.campaignId,
        totalViewsTracked: e.totalViewsTracked,
        totalEarnings: (e.totalEarnings / 100).toFixed(2), // Convert cents to GHS
        payoutStatus: e.payoutStatus,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
    }));
}

export async function getCampaignEarnings(campaignId: string) {
    const earnings = await db.query.distributorEarnings.findMany({
        where: eq(distributorEarnings.campaignId, campaignId),
    });

    return earnings.map((e) => ({
        id: e.id,
        distributorUserId: e.distributorUserId,
        totalViewsTracked: e.totalViewsTracked,
        totalEarnings: (e.totalEarnings / 100).toFixed(2), // Convert cents to GHS
        payoutStatus: e.payoutStatus,
        createdAt: e.createdAt.toISOString(),
        updatedAt: e.updatedAt.toISOString(),
    }));
}

export async function getTotalDistributorEarnings(distributorUserId: string) {
    const result = await db
        .select({
            totalEarnings: sql<number>`coalesce(sum(${distributorEarnings.totalEarnings}), 0)`,
            totalViews: sql<number>`coalesce(sum(${distributorEarnings.totalViewsTracked}), 0)`,
        })
        .from(distributorEarnings)
        .where(eq(distributorEarnings.distributorUserId, distributorUserId));

    const data = result[0];
    return {
        totalEarnings: ((data?.totalEarnings || 0) / 100).toFixed(2), // Convert cents to GHS
        totalViews: data?.totalViews || 0,
    };
}
