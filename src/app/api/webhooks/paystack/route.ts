import { createHmac } from 'crypto';
import { NextResponse } from 'next/server';
import { markPaymentConfirmed } from '@/server/repositories/platform-repository';

type PaystackWebhookPayload = {
    event: string;
    data: {
        reference?: string;
        status?: string;
    };
};

export async function POST(request: Request) {
    const signature = request.headers.get('x-paystack-signature');
    const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;

    if (!signature || !webhookSecret) {
        return NextResponse.json({ error: 'Missing paystack signature or webhook secret' }, { status: 400 });
    }

    const rawBody = await request.text();
    const expectedSignature = createHmac('sha512', webhookSecret).update(rawBody).digest('hex');

    if (signature !== expectedSignature) {
        return NextResponse.json({ error: 'Invalid paystack webhook signature' }, { status: 400 });
    }

    const payload = JSON.parse(rawBody) as PaystackWebhookPayload;

    if (payload.event === 'charge.success' && payload.data.reference && payload.data.status === 'success') {
        await markPaymentConfirmed({
            provider: 'PAYSTACK',
            providerReference: payload.data.reference,
            eventType: payload.event,
            payload: payload as unknown as Record<string, unknown>,
        });
    }

    return NextResponse.json({ received: true });
}
