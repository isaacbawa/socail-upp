import { isQueueEnabled } from '@/server/queue/runtime';

const paystackBaseUrl = 'https://api.paystack.co';
const paystackKey = process.env.PAYSTACK_SECRET_KEY;

if (!paystackKey && isQueueEnabled()) {
    throw new Error('PAYSTACK_SECRET_KEY is required in production.');
}

async function paystackRequest<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${paystackBaseUrl}${path}`, {
        ...init,
        headers: {
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
            'Content-Type': 'application/json',
            ...(init?.headers ?? {}),
        },
    });

    const payload = (await response.json()) as T;
    if (!response.ok) {
        throw new Error('Paystack request failed.');
    }

    return payload;
}

export type PaystackInitializeResponse = {
    status: boolean;
    message: string;
    data: {
        authorization_url: string;
        access_code: string;
        reference: string;
    };
};

export async function initializePaystackPayment(input: {
    email: string;
    amount: number;
    reference: string;
    callback_url: string;
}): Promise<PaystackInitializeResponse> {
    return paystackRequest<PaystackInitializeResponse>('/transaction/initialize', {
        method: 'POST',
        body: JSON.stringify(input),
    });
}
