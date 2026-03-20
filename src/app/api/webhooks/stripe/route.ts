import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { stripe } from '@/server/payments/stripe';
import { markPaymentConfirmed } from '@/server/repositories/platform-repository';

export async function POST(request: Request) {
    const signature = request.headers.get('stripe-signature');
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!signature || !webhookSecret) {
        return NextResponse.json({ error: 'Missing stripe signature or webhook secret' }, { status: 400 });
    }

    const payload = await request.text();

    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch {
        return NextResponse.json({ error: 'Invalid stripe webhook signature' }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session;

        await markPaymentConfirmed({
            provider: 'STRIPE',
            providerReference: session.id,
            eventType: event.type,
            payload: event as unknown as Record<string, unknown>,
        });
    }

    return NextResponse.json({ received: true });
}
