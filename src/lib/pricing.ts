export const PRICING_TIERS = {
    TIER_1: {
        id: 'TIER_1',
        name: 'Starter Reach',
        priceGHS: 100,
        maxCreators: 25,
        durationDays: 7,
        features: [
            'Up to 25 small creators can pick your content',
            'Campaign listed for 7 days',
            'Basic analytics',
        ],
    },
    TIER_2: {
        id: 'TIER_2',
        name: 'Growth Reach',
        priceGHS: 200,
        maxCreators: 75,
        durationDays: 14,
        features: [
            'Up to 75 creators',
            'Campaign listed for 14 days',
            'Priority visibility in feed',
            'Analytics: posts and estimated views',
        ],
    },
    TIER_3: {
        id: 'TIER_3',
        name: 'Scale Reach',
        priceGHS: 300,
        maxCreators: 150,
        durationDays: 30,
        features: [
            'Up to 150 creators',
            'Campaign listed for 30 days',
            'Priority + featured campaign badge',
            'Early access to top creators',
        ],
    },
} as const;

export const ADD_ONS = {
    LIGHT_BOOST: {
        id: 'LIGHT_BOOST',
        name: 'Light Boost',
        priceGHS: 50,
        description: 'Light visibility boost to reach more creators.',
    },
    MEDIUM_BOOST: {
        id: 'MEDIUM_BOOST',
        name: 'Medium Boost',
        priceGHS: 75,
        description: 'Medium visibility boost for stronger campaign reach.',
    },
    AGGRESSIVE_BOOST: {
        id: 'AGGRESSIVE_BOOST',
        name: 'Aggressive Boost',
        priceGHS: 100,
        description: 'Highest visibility boost for maximum creator reach.',
    },
} as const;

export const SUPPORTED_CHANNELS = ['TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS', 'FACEBOOK'] as const;

export const DISTRIBUTOR_PAYOUT = {
    MIN_GHS_PER_1K_VIEWS: 5,
    DEFAULT_GHS_PER_1K_VIEWS: 5,
} as const;

export type PricingTierId = keyof typeof PRICING_TIERS;
export type AddOnId = keyof typeof ADD_ONS;

export function calculateAddOnsTotal(addOnIds: AddOnId[]) {
    return addOnIds.reduce((total, addOnId) => total + (ADD_ONS[addOnId]?.priceGHS ?? 0), 0);
}

export function calculateCampaignTotalGHS(tierId: PricingTierId, addOnIds: AddOnId[]) {
    const base = PRICING_TIERS[tierId].priceGHS;
    return base + calculateAddOnsTotal(addOnIds);
}