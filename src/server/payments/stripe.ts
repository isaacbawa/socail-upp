import Stripe from 'stripe';
import { isQueueEnabled } from '@/server/queue/runtime';

const stripeKey = process.env.STRIPE_SECRET_KEY;

export const stripe = stripeKey
    ? new Stripe(stripeKey, {
        apiVersion: '2025-08-27.basil',
    })
    : (isQueueEnabled()
        ? (() => {
            throw new Error('STRIPE_SECRET_KEY is required in production.');
        })()
        : null) as any;
