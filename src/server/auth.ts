import { auth } from '@clerk/nextjs/server';

export function generateId(prefix: string): string {
    return `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`;
}

export async function requireAuthUserId(): Promise<string> {
    const { userId } = await auth();
    if (!userId) {
        throw new Error('Unauthorized');
    }
    return userId;
}
