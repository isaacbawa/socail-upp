import { config as loadEnv } from 'dotenv';
import { neon } from '@neondatabase/serverless';

loadEnv({ path: '.env.local' });
loadEnv({ path: '.env' });

const REQUIRED_TABLES = [
    'users',
    'campaigns',
    'campaign_rules',
    'campaign_participants',
    'clip_assets',
    'submissions',
    'submission_metrics',
    'attribution_records',
    'payments',
    'payment_events',
    'tracking_jobs',
] as const;

async function main() {
    if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL is required.');
    }

    const sql = neon(process.env.DATABASE_URL);

    const missingTables: string[] = [];

    for (const tableName of REQUIRED_TABLES) {
        const relationName = `public.${tableName}`;
        const rows = await sql`
            select to_regclass(${relationName}) as relation_name
        ` as Array<{ relation_name: string | null }>;

        if (!rows[0]?.relation_name) {
            missingTables.push(tableName);
        }
    }

    if (missingTables.length > 0) {
        console.error('Database check failed. Missing tables:', missingTables.join(', '));
        process.exit(1);
    }

    console.log('Database check passed. All required tables are present.');
}

main().catch((error) => {
    console.error('Database check failed:', error);
    process.exit(1);
});