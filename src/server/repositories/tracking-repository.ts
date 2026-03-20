import { and, asc, eq, lte } from 'drizzle-orm';
import { db } from '@/server/db/client';
import { campaigns, submissions, submissionMetrics, trackingJobs } from '@/server/db/schema';
import { generateId } from '@/server/auth';

export async function listDueSubmissions(limit = 200) {
    const now = new Date();

    const rows = await db
        .select({
            submissionId: submissions.id,
            campaignId: submissions.campaignId,
            platform: submissions.platform,
            postUrl: submissions.postUrl,
            submittedAt: submissions.submittedAt,
            trackingNextRunAt: submissions.trackingNextRunAt,
            campaignEndsAt: campaigns.endsAt,
            campaignStatus: campaigns.status,
        })
        .from(submissions)
        .innerJoin(campaigns, eq(campaigns.id, submissions.campaignId))
        .where(
            and(
                eq(submissions.status, 'VALIDATED'),
                eq(campaigns.status, 'ACTIVE'),
                lte(submissions.trackingNextRunAt, now),
            ),
        )
        .orderBy(asc(submissions.trackingNextRunAt))
        .limit(limit);

    return rows;
}

export async function markTrackingScheduled(input: {
    submissionId: string;
    campaignId: string;
    queueJobId: string;
    scheduledFor: Date;
}) {
    await db.insert(trackingJobs).values({
        id: generateId('trj'),
        submissionId: input.submissionId,
        campaignId: input.campaignId,
        status: 'SCHEDULED',
        queueJobId: input.queueJobId,
        scheduledFor: input.scheduledFor,
        updatedAt: new Date(),
    });
}

export async function markTrackingStarted(queueJobId: string, attemptsMade: number) {
    await db
        .update(trackingJobs)
        .set({
            status: 'STARTED',
            attemptsMade,
            startedAt: new Date(),
            updatedAt: new Date(),
            errorMessage: null,
        })
        .where(eq(trackingJobs.queueJobId, queueJobId));
}

export async function markTrackingRetrying(input: {
    queueJobId: string;
    attemptsMade: number;
    nextAttemptAt: Date | null;
    errorMessage: string;
}) {
    await db
        .update(trackingJobs)
        .set({
            status: 'RETRYING',
            attemptsMade: input.attemptsMade,
            nextAttemptAt: input.nextAttemptAt,
            errorMessage: input.errorMessage,
            updatedAt: new Date(),
        })
        .where(eq(trackingJobs.queueJobId, input.queueJobId));
}

export async function markTrackingFailed(input: {
    queueJobId: string;
    attemptsMade: number;
    errorMessage: string;
}) {
    await db
        .update(trackingJobs)
        .set({
            status: 'FAILED',
            attemptsMade: input.attemptsMade,
            errorMessage: input.errorMessage,
            finishedAt: new Date(),
            updatedAt: new Date(),
        })
        .where(eq(trackingJobs.queueJobId, input.queueJobId));
}

export async function markTrackingSucceeded(input: {
    queueJobId: string;
    attemptsMade: number;
    submissionId: string;
    nextRunAt: Date | null;
}) {
    const now = new Date();

    await db.transaction(async (tx) => {
        await tx
            .update(trackingJobs)
            .set({
                status: 'SUCCEEDED',
                attemptsMade: input.attemptsMade,
                finishedAt: now,
                updatedAt: now,
                errorMessage: null,
            })
            .where(eq(trackingJobs.queueJobId, input.queueJobId));

        await tx
            .update(submissions)
            .set({
                trackingLastRunAt: now,
                trackingNextRunAt: input.nextRunAt,
            })
            .where(eq(submissions.id, input.submissionId));
    });
}

export async function getSubmissionTrackingContext(submissionId: string) {
    const row = await db
        .select({
            id: submissions.id,
            campaignId: submissions.campaignId,
            submittedAt: submissions.submittedAt,
            campaignEndsAt: campaigns.endsAt,
        })
        .from(submissions)
        .innerJoin(campaigns, eq(campaigns.id, submissions.campaignId))
        .where(eq(submissions.id, submissionId))
        .limit(1);

    return row[0] ?? null;
}

export async function setNextTrackingRun(submissionId: string, nextRunAt: Date | null) {
    await db
        .update(submissions)
        .set({
            trackingNextRunAt: nextRunAt,
            trackingLastRunAt: new Date(),
        })
        .where(eq(submissions.id, submissionId));
}

export async function getLatestMetricsSnapshot(submissionId: string) {
    const row = await db
        .select({
            views: submissionMetrics.views,
            likes: submissionMetrics.likes,
            comments: submissionMetrics.comments,
        })
        .from(submissionMetrics)
        .where(eq(submissionMetrics.submissionId, submissionId))
        .orderBy(asc(submissionMetrics.capturedAt));

    return row[row.length - 1] ?? null;
}

export async function getSubmissionReplayContext(submissionId: string) {
    const row = await db
        .select({
            submissionId: submissions.id,
            campaignId: submissions.campaignId,
            platform: submissions.platform,
            postUrl: submissions.postUrl,
        })
        .from(submissions)
        .where(eq(submissions.id, submissionId))
        .limit(1);

    return row[0] ?? null;
}
