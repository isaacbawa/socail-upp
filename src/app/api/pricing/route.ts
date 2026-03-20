import { NextResponse } from 'next/server';
import {
    PRICING_TIERS,
    ADD_ONS,
    DISTRIBUTOR_PAYOUT_CONFIG,
    SUPPORTED_CHANNELS,
} from '@/server/pricing-config';

export async function GET() {
    try {
        return NextResponse.json({
            data: {
                pricingTiers: Object.values(PRICING_TIERS),
                addOns: Object.values(ADD_ONS),
                channels: SUPPORTED_CHANNELS,
                payoutConfig: {
                    minimumRatePerThousandViews: DISTRIBUTOR_PAYOUT_CONFIG.MINIMUM_RATE_PER_1K_VIEWS,
                    maximumRatePerThousandViews: DISTRIBUTOR_PAYOUT_CONFIG.MAXIMUM_RATE_PER_1K_VIEWS,
                    basis: DISTRIBUTOR_PAYOUT_CONFIG.PAYMENT_BASIS,
                    currency: DISTRIBUTOR_PAYOUT_CONFIG.CURRENCY,
                },
            },
        });
    } catch (error) {
        console.error('[api/pricing] Failed to fetch pricing info:', error);
        return NextResponse.json(
            { error: 'Failed to fetch pricing information.' },
            { status: 500 },
        );
    }
}
