import { DISTRIBUTOR_PAYOUT } from '@/lib/pricing';

export {
    ADD_ONS,
    PRICING_TIERS,
    SUPPORTED_CHANNELS,
    calculateAddOnsTotal,
    calculateCampaignTotalGHS,
    type AddOnId,
    type PricingTierId,
} from '@/lib/pricing';

export const DISTRIBUTOR_PAYOUT_CONFIG = {
    MINIMUM_RATE_PER_1K_VIEWS: DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS,
    MAXIMUM_RATE_PER_1K_VIEWS: 100,
    PAYMENT_BASIS: 'VIEWS_PER_1000',
    CURRENCY: 'GHS',
} as const;
