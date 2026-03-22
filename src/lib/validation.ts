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

export const campaignContentAssetSchema = z.object({
    mediaRef: z.string().min(1),
    driveFileId: z.string().min(1),
    driveFolderId: z.string().min(1).nullable().optional(),
    name: z.string().min(1),
    type: z.string().min(1),
    size: z.number().int().nonnegative(),
    webViewLink: z.string().url().nullable().optional(),
    webContentLink: z.string().url().nullable().optional(),
});

export const createCampaignSchema = z.object({
    ownerId: z.string().min(2),
    title: z.string().min(6).max(120),
    description: z.string().min(20).max(2000),
    contentInputType: z.enum(['UPLOAD', 'EXTERNAL_LINK']),
    contentUrl: z.string().min(1),
    contentAssets: z.array(campaignContentAssetSchema).default([]),
    rules: campaignRulesSchema,
    maxDistributors: z.number().int().min(1).max(5000),
    durationDays: z.number().int().min(1).max(90),
    feeAmount: z.number().positive(),
    currency: z.enum(['USD', 'NGN', 'GHS']),
    storageFolderId: z.string().min(1).optional(),
    storageFolderName: z.string().min(1).optional(),
    // New pricing tier fields
    pricingTier: pricingTierSchema.default('TIER_1'),
    selectedAddOns: z.array(addOnSchema).default([]),
    // Distributor payout rate in GH₵ per 1000 views (minimum 5)
    payoutRatePerThousandViews: z.number().int().min(5).default(5),
}).superRefine((value, ctx) => {
    const isAssetRef = (candidate: string): boolean => {
        const urlCandidate = z.string().url().safeParse(candidate);
        if (urlCandidate.success) return true;
        return candidate.startsWith('gdrive://');
    };

    const raw = value.contentUrl.trim();

    if (value.contentInputType === 'EXTERNAL_LINK') {
        if (!z.string().url().safeParse(raw).success) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'External-link campaigns require a valid URL.',
                path: ['contentUrl'],
            });
        }
        return;
    }

    if (value.contentAssets.length === 0 || !value.contentAssets.every((item) => isAssetRef(item.mediaRef))) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Upload campaigns require at least one Google Drive asset.',
            path: ['contentAssets'],
        });
        return;
    }

    if (!isAssetRef(raw)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Upload campaigns require a valid Google Drive media reference.',
            path: ['contentUrl'],
        });
    }
});

export const joinCampaignSchema = z.object({
    distributorId: z.string().min(2),
});

export const createClipSchema = z.object({
    distributorId: z.string().min(2),
    sourceContentUrl: z.string().min(1).optional(),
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
