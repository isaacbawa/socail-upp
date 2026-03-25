import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { z } from 'zod';
import { stripe } from '@/server/payments/stripe';
import { initializePaystackPayment } from '@/server/payments/paystack';
import {
    activateCampaignByAdmin,
    activateCampaignIfPaid,
    createPaymentRecord,
    getCampaignById,
    upsertAuthedUser,
} from '@/server/repositories/platform-repository';
import { isQueueEnabled } from '@/server/queue/runtime';

const initializePaymentSchema = z.object({
    campaignId: z.string().min(3),
    provider: z.enum(['STRIPE', 'PAYSTACK']),
});

export async function POST(request: Request) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await request.json();
    const parsed = initializePaymentSchema.safeParse(payload);

    if (!parsed.success) {
        return NextResponse.json(
            { error: 'Invalid payment initialization payload', details: parsed.error.flatten() },
            { status: 400 },
        );
    }

    const campaign = await getCampaignById(parsed.data.campaignId);
    if (!campaign) {
        return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const user = await currentUser();
    const owner = await upsertAuthedUser({
        clerkUserId: userId,
        email: user?.primaryEmailAddress?.emailAddress,
        displayName: user?.fullName,
        role: 'OWNER',
    });

    if (owner.role === 'ADMIN') {
        const activatedCampaign = await activateCampaignByAdmin(campaign.id);
        return NextResponse.json({
            data: {
                provider: 'ADMIN_BYPASS',
                checkoutUrl: null,
                reference: null,
                activated: true,
                campaign: activatedCampaign,
            },
        });
    }

    if (campaign.ownerId !== owner.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // In development mode (QUEUE_ENABLED=0), bypass payment and activate directly
    const isDevMode = !isQueueEnabled();
    if (isDevMode) {
        try {
            const activatedCampaign = await activateCampaignIfPaid(campaign.id);
            return NextResponse.json({
                data: {
                    provider: 'DEV_BYPASS',
                    checkoutUrl: null,
                    reference: null,
                    activated: true,
                    campaign: activatedCampaign,
                },
            });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to activate campaign';
            return NextResponse.json({ error: errorMessage }, { status: 400 });
        }
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:9002';

    if (parsed.data.provider === 'STRIPE') {
        if (campaign.currency === 'GHS') {
            return NextResponse.json(
                { error: 'Stripe checkout is not available for GHS campaigns. Use Paystack.' },
                { status: 400 },
            );
        }

        const checkoutSession = await stripe.checkout.sessions.create({
            mode: 'payment',
            success_url: `${appUrl}/owner/campaigns/new?payment=success`,
            cancel_url: `${appUrl}/owner/campaigns/new?payment=cancelled`,
            line_items: [
                {
                    quantity: 1,
                    price_data: {
                        currency: campaign.currency.toLowerCase(),
                        unit_amount: campaign.feeAmount,
                        product_data: {
                            name: `Campaign Activation: ${campaign.title}`,
                            description: 'Campaign fee payment for activation',
                        },
                    },
                },
            ],
            metadata: {
                campaignId: campaign.id,
                ownerUserId: owner.id,
            },
        });

        await createPaymentRecord({
            campaignId: campaign.id,
            ownerUserId: owner.id,
            provider: 'STRIPE',
            providerReference: checkoutSession.id,
            amount: campaign.feeAmount,
            currency: campaign.currency,
            metadata: {
                checkoutSessionId: checkoutSession.id,
            },
        });

        return NextResponse.json({
            data: {
                provider: 'STRIPE',
                checkoutUrl: checkoutSession.url,
                reference: checkoutSession.id,
            },
        });
    }

    const email = user?.primaryEmailAddress?.emailAddress;
    if (!email) {
        return NextResponse.json(
            { error: 'Primary email is required for Paystack initialization' },
            { status: 400 },
        );
    }

    const paystackReference = `paystack_${crypto.randomUUID().replaceAll('-', '')}`;

    const paystackResponse = await initializePaystackPayment({
        email,
        amount: campaign.feeAmount,
        reference: paystackReference,
        callback_url: `${appUrl}/owner/campaigns/new?payment=success`,
    });

    await createPaymentRecord({
        campaignId: campaign.id,
        ownerUserId: owner.id,
        provider: 'PAYSTACK',
        providerReference: paystackResponse.data.reference,
        amount: campaign.feeAmount,
        currency: campaign.currency,
        metadata: {
            authorizationUrl: paystackResponse.data.authorization_url,
        },
    });

    return NextResponse.json({
        data: {
            provider: 'PAYSTACK',
            checkoutUrl: paystackResponse.data.authorization_url,
            reference: paystackResponse.data.reference,
        },
    });
}

