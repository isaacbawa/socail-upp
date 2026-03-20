/**
 * Type definitions for campaign pricing and payout system
 */

export type PricingTierId = 'TIER_1' | 'TIER_2' | 'TIER_3';

export type AddOnId = 'LIGHT_BOOST' | 'MEDIUM_BOOST' | 'AGGRESSIVE_BOOST';

export type SupportedChannel = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';

export type PayoutStatus = 'PENDING' | 'COMPLETED';

export interface PricingTierConfig {
    id: PricingTierId;
    name: string;
    priceGHS: number;
    maxCreators: number;
    durationDays: number;
    features: string[];
}

export interface AddOnConfig {
    id: AddOnId;
    name: string;
    priceGHS: number;
    description: string;
    multiplier: number;
}

export interface DistributorPayoutConfig {
    MINIMUM_RATE_PER_1K_VIEWS: number;
    MAXIMUM_RATE_PER_1K_VIEWS: number;
    PAYMENT_BASIS: 'VIEWS_PER_1000';
    CURRENCY: 'GHS';
}

export interface CampaignPricingInput {
    pricingTier: PricingTierId;
    selectedAddOns?: AddOnId[];
    payoutRatePerThousandViews: number;
}

export interface DistributorEarnings {
    id: string;
    campaignId: string;
    distributorUserId?: string;
    totalViewsTracked: number;
    totalEarnings: string; // In GHS (formatted)
    payoutStatus: PayoutStatus;
    createdAt: string;
    updatedAt: string;
}

export interface DistributorEarningsSummary {
    totalEarnings: string; // In GHS
    totalViews: number;
}

export interface CampaignEarningsResponse {
    campaignId: string;
    campaignTitle: string;
    totalDistributorEarnings: string;
    totalDistributorViews: number;
    distributors: DistributorEarnings[];
}

export interface PricingConfigResponse {
    pricingTiers: PricingTierConfig[];
    addOns: AddOnConfig[];
    channels: SupportedChannel[];
    payoutConfig: {
        minimumRatePerThousandViews: number;
        maximumRatePerThousandViews: number;
        basis: 'VIEWS_PER_1000';
        currency: 'GHS';
    };
}

export interface DistributorEarningsResponse {
    totalEarnings: string;
    totalViews: number;
    campaigns: DistributorEarnings[];
}
