import IORedis from 'ioredis';

export type ProviderPolicy = {
    minIntervalMs: number;
    maxAttempts: number;
    baseBackoffMs: number;
    breakerFailureThreshold: number;
    breakerOpenMs: number;
};

export const providerPolicies: Record<'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK', ProviderPolicy> = {
    TIKTOK: {
        minIntervalMs: 1200,
        maxAttempts: 4,
        baseBackoffMs: 1500,
        breakerFailureThreshold: 5,
        breakerOpenMs: 90_000,
    },
    INSTAGRAM: {
        minIntervalMs: 1800,
        maxAttempts: 4,
        baseBackoffMs: 2000,
        breakerFailureThreshold: 5,
        breakerOpenMs: 120_000,
    },
    YOUTUBE_SHORTS: {
        minIntervalMs: 700,
        maxAttempts: 3,
        baseBackoffMs: 1000,
        breakerFailureThreshold: 6,
        breakerOpenMs: 60_000,
    },
    FACEBOOK: {
        minIntervalMs: 1700,
        maxAttempts: 4,
        baseBackoffMs: 1800,
        breakerFailureThreshold: 5,
        breakerOpenMs: 120_000,
    },
};

type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

let redis: IORedis | null = null;

function getRedisClient(): IORedis | null {
    if (!process.env.REDIS_URL) return null;
    if (!redis) {
        redis = new IORedis(process.env.REDIS_URL, {
            maxRetriesPerRequest: null,
            enableReadyCheck: true,
        });
    }
    return redis;
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getCircuitState(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<CircuitState> {
    const client = getRedisClient();
    if (!client) return 'CLOSED';

    const key = `breaker:provider:${platform}:state`;
    const state = await client.get(key);
    if (state === 'OPEN' || state === 'HALF_OPEN' || state === 'CLOSED') {
        return state;
    }

    return 'CLOSED';
}

async function setCircuitState(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK', state: CircuitState, ttlMs?: number): Promise<void> {
    const client = getRedisClient();
    if (!client) return;

    const key = `breaker:provider:${platform}:state`;
    if (ttlMs && ttlMs > 0) {
        await client.set(key, state, 'PX', ttlMs);
        return;
    }

    await client.set(key, state);
}

async function incrementFailureCount(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<number> {
    const client = getRedisClient();
    if (!client) return 0;

    const key = `breaker:provider:${platform}:failures`;
    const failures = await client.incr(key);
    await client.pexpire(key, 15 * 60 * 1000);
    return failures;
}

async function resetFailureCount(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<void> {
    const client = getRedisClient();
    if (!client) return;
    await client.del(`breaker:provider:${platform}:failures`);
}

async function assertCircuitAllowsRequest(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<void> {
    const policy = providerPolicies[platform];
    const state = await getCircuitState(platform);

    if (state === 'OPEN') {
        throw new Error(`Provider circuit breaker is OPEN for ${platform}.`);
    }

    if (state === 'HALF_OPEN') {
        return;
    }

    // Keep closed state by default.
    await setCircuitState(platform, 'CLOSED', policy.breakerOpenMs);
}

async function onProviderSuccess(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<void> {
    await resetFailureCount(platform);
    await setCircuitState(platform, 'CLOSED');
}

async function onProviderFailure(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<void> {
    const policy = providerPolicies[platform];
    const failures = await incrementFailureCount(platform);

    if (failures >= policy.breakerFailureThreshold) {
        await setCircuitState(platform, 'OPEN', policy.breakerOpenMs);
        return;
    }

    const state = await getCircuitState(platform);
    if (state === 'HALF_OPEN') {
        await setCircuitState(platform, 'OPEN', policy.breakerOpenMs);
    }
}

export async function enforceProviderThrottle(platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'): Promise<void> {
    const policy = providerPolicies[platform];
    const client = getRedisClient();

    if (!client) {
        await sleep(policy.minIntervalMs);
        return;
    }

    const key = `throttle:provider:${platform}`;
    const jitterMs = Math.floor(Math.random() * 120);

    while (true) {
        const lock = await client.set(key, Date.now().toString(), 'PX', policy.minIntervalMs, 'NX');
        if (lock === 'OK') {
            return;
        }

        const ttl = await client.pttl(key);
        const waitFor = Math.max(ttl, 80) + jitterMs;
        await sleep(waitFor);
    }
}

export async function withProviderRetry<T>(input: {
    platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';
    execute: () => Promise<T>;
}): Promise<T> {
    const policy = providerPolicies[input.platform];

    let lastError: unknown = null;

    for (let attempt = 1; attempt <= policy.maxAttempts; attempt += 1) {
        await assertCircuitAllowsRequest(input.platform);
        await enforceProviderThrottle(input.platform);

        try {
            const result = await input.execute();
            await onProviderSuccess(input.platform);
            return result;
        } catch (error) {
            await onProviderFailure(input.platform);
            lastError = error;
            if (attempt >= policy.maxAttempts) {
                break;
            }

            const backoff = policy.baseBackoffMs * 2 ** (attempt - 1);
            const jitter = Math.floor(Math.random() * 250);
            await sleep(backoff + jitter);

            // After cooldown, allow a probe attempt in half-open mode.
            if (attempt === policy.maxAttempts - 1) {
                await setCircuitState(input.platform, 'HALF_OPEN', Math.floor(policy.breakerOpenMs / 2));
            }
        }
    }

    throw lastError instanceof Error ? lastError : new Error('Provider ingestion failed after retries.');
}
