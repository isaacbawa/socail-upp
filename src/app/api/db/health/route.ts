import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { sql } from 'drizzle-orm';
import { db } from '@/server/db/client';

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

type TableCheckRow = {
    table_name: string;
    relation_name: string | null;
};

export async function GET() {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tableNamesSql = sql.join(
        REQUIRED_TABLES.map((tableName) => sql`${tableName}`),
        sql`, `,
    );

    const tableChecks = await db.execute<TableCheckRow>(sql`
        select
            t.table_name,
            to_regclass('public.' || t.table_name) as relation_name
        from (
            values (${tableNamesSql})
        ) as t(table_name)
    `);

    const rows = Array.from(tableChecks.rows ?? []);
    const missingTables = rows
        .filter((row) => !row.relation_name)
        .map((row) => row.table_name);

    const payload = {
        data: {
            connected: true,
            requiredTables: REQUIRED_TABLES,
            missingTables,
            migrated: missingTables.length === 0,
            checkedAt: new Date().toISOString(),
        },
    };

    if (missingTables.length > 0) {
        return NextResponse.json(payload, { status: 503 });
    }

    return NextResponse.json(payload);
}
