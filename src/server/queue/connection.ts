import { ConnectionOptions } from 'bullmq';

if (!process.env.REDIS_URL) {
    console.warn(
        '[queue/connection] REDIS_URL is not set. Queue operations will fail. ' +
        'Set REDIS_URL in your .env.local to a valid Redis connection string (e.g., redis://localhost:6379).',
    );
}

const getRedisConnection = (): ConnectionOptions => {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    const redisUrlValue = redisUrl.includes('://')
        ? redisUrl
        : `redis://${redisUrl}`;

    try {
        const url = new URL(redisUrlValue);
        return {
            host: url.hostname,
            port: Number(url.port || 6379),
            username: url.username || undefined,
            password: url.password || undefined,
            tls: url.protocol === 'rediss:' ? {} : undefined,
            maxRetriesPerRequest: null,
            enableReadyCheck: false, // Disable to allow graceful degradation in dev
            connectTimeout: 5000, // Fail fast if Redis is unavailable
            retryStrategy: (times: number) => {
                // Don't hammer Redis in dev mode
                if (times > 3) return null;
                return Math.min(times * 100, 1000);
            },
        };
    } catch (error) {
        console.error('[queue/connection] Failed to parse REDIS_URL:', error);
        return {
            host: 'localhost',
            port: 6379,
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
            connectTimeout: 5000,
            retryStrategy: () => null,
        };
    }
};

export const redisConnection: ConnectionOptions = getRedisConnection();
