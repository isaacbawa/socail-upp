import { ConnectionOptions } from 'bullmq';

if (!process.env.REDIS_URL) {
    throw new Error('REDIS_URL is required for BullMQ orchestration.');
}

const redisUrlValue = process.env.REDIS_URL.includes('://')
    ? process.env.REDIS_URL
    : `redis://${process.env.REDIS_URL}`;

const redisUrl = new URL(redisUrlValue);

export const redisConnection: ConnectionOptions = {
    host: redisUrl.hostname,
    port: Number(redisUrl.port || 6379),
    username: redisUrl.username || undefined,
    password: redisUrl.password || undefined,
    tls: redisUrl.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
};
