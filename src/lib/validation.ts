import { z } from 'zod';

export const platformSchema = z.enum(['TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS', 'FACEBOOK']);

export const pricingTierSchema = z.enum(['TIER_1', 'TIER_2', 'TIER_3']);

export const addOnSchema = z.enum(['LIGHT_BOOST', 'MEDIUM_BOOST', 'AGGRESSIVE_BOOST']);

export const campaignRulesSchema = z.object({
    clipOnly: z.boolean().default(true),
    captionsAllowed: z.boolean(),
    voiceoverAllowed: z.boolean(),
    overlayTextAllowed: z.boolean(),
    reactionAllowed: z.boolean(),
    allowedPlatforms: z.array(platformSchema).min(1),
});

export const createCampaignSchema = z.object({
    ownerId: z.string().min(2),
    title: z.string().min(6).max(120),
    description: z.string().min(20).max(2000),
    contentInputType: z.enum(['UPLOAD', 'EXTERNAL_LINK']),
    contentUrl: z.string().min(1),
    rules: campaignRulesSchema,
    maxDistributors: z.number().int().min(1).max(5000),
    durationDays: z.number().int().min(1).max(90),
    feeAmount: z.number().positive(),
    currency: z.enum(['USD', 'NGN', 'GHS']),
    // New pricing tier fields
    pricingTier: pricingTierSchema.default('TIER_1'),
    selectedAddOns: z.array(addOnSchema).default([]),
    // Distributor payout rate in GH₵ per 1000 views (minimum 5)
    payoutRatePerThousandViews: z.number().int().min(5).default(5),
}).superRefine((value, ctx) => {
    const isAssetRef = (candidate: string): boolean => {
        const urlCandidate = z.string().url().safeParse(candidate);
        if (urlCandidate.success) return true;
        return candidate.startsWith('/uploads/') || candidate.startsWith('s3://');
    };

    const raw = value.contentUrl.trim();

    if (value.contentInputType === 'EXTERNAL_LINK') {
        if (!isAssetRef(raw)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'External-link campaigns require a valid source reference.',
                path: ['contentUrl'],
            });
        }
        return;
    }

    // UPLOAD path: accept either a direct URL or a JSON array of uploaded clip URLs.
    if (isAssetRef(raw)) {
        return;
    }

    try {
        const parsedJson = JSON.parse(raw) as unknown;
        const urls = z.array(z.string().min(1)).min(1).safeParse(parsedJson);
        if (!urls.success || !urls.data.every((item) => isAssetRef(item))) {
            throw new Error('invalid uploaded asset list');
        }
    } catch {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Upload campaigns require a valid media URL or a JSON array of media URLs.',
            path: ['contentUrl'],
        });
    }
});

export const joinCampaignSchema = z.object({
    distributorId: z.string().min(2),
});

export const createClipSchema = z.object({
    distributorId: z.string().min(2),
    clipUrl: z.string().url(),
    durationSeconds: z.number().int().min(5).max(180),
    hasVoiceover: z.boolean(),
    hasReactionOverlay: z.boolean(),
    hasTextOverlay: z.boolean(),
    captions: z.array(z.string().min(1)).default([]),
});

export const submitPostSchema = z.object({
    distributorId: z.string().min(2),
    clipAssetId: z.string().min(2),
    platform: platformSchema,
    postUrl: z.string().url(),
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type JoinCampaignInput = z.infer<typeof joinCampaignSchema>;
export type CreateClipInput = z.infer<typeof createClipSchema>;
export type SubmitPostInput = z.infer<typeof submitPostSchema>;
