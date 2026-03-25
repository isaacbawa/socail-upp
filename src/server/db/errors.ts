export function hasPostgresErrorCode(error: unknown, code: string): boolean {
    const queue: unknown[] = [error];

    while (queue.length > 0) {
        const current = queue.pop();
        if (!current || typeof current !== 'object') continue;

        const currentCode = (current as { code?: unknown }).code;
        if (currentCode === code) {
            return true;
        }

        const cause = (current as { cause?: unknown }).cause;
        if (cause) {
            queue.push(cause);
        }

        if (current instanceof AggregateError) {
            for (const nested of current.errors) {
                queue.push(nested);
            }
        }
    }

    return false;
}

export function isMissingRelationError(error: unknown): boolean {
    return hasPostgresErrorCode(error, '42P01');
}

export function isMissingColumnError(error: unknown): boolean {
    return hasPostgresErrorCode(error, '42703');
}

export function isMissingSchemaError(error: unknown): boolean {
    return isMissingRelationError(error) || isMissingColumnError(error);
}