function parseBooleanFlag(value: string | undefined): boolean | null {
    if (!value) return null;

    const normalized = value.trim().toLowerCase();
    if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'off'].includes(normalized)) return false;

    return null;
}

export function isQueueEnabled(): boolean {
    const explicit = parseBooleanFlag(process.env.QUEUE_ENABLED);
    if (explicit !== null) {
        return explicit;
    }

    // Safe default: local development runs without Redis unless explicitly enabled.
    return process.env.NODE_ENV === 'production';
}
