function normalizeEmail(value: string | null | undefined): string {
    return (value ?? '').trim().toLowerCase();
}

export function getPlatformAdminEmails(): string[] {
    const raw = process.env.PLATFORM_ADMIN_EMAILS ?? process.env.PLATFORM_ADMIN_EMAIL ?? '';

    return raw
        .split(',')
        .map((email) => normalizeEmail(email))
        .filter(Boolean);
}

export function isPlatformAdminEmail(email: string | null | undefined): boolean {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) return false;

    return getPlatformAdminEmails().includes(normalizedEmail);
}