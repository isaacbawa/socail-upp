export type SchedulerJobData = {
    trigger: 'MANUAL' | 'CRON' | 'PAYMENT_ACTIVATION';
    requestedAt: string;
};

export type SchedulerJobName = 'schedule-tick';

export type MetricsIngestionJobData = {
    submissionId: string;
    campaignId: string;
    platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';
    postUrl: string;
    scheduledFor: string;
    deadLetterReplayCount?: number;
};

export type MetricsIngestionJobName = 'ingest-submission';

export type DeadLetterJobData = {
    queueJobId: string;
    submissionId: string;
    campaignId: string;
    platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';
    postUrl: string;
    attemptsMade: number;
    finalErrorMessage: string;
    failedAt: string;
    replayCount: number;
};

export type DeadLetterJobName = 'ingest-dead-letter';

export type MediaProcessingJobData = {
    mediaRef: string;
    uploadedByUserId: string;
    uploadedAt: string;
    originalName: string;
    contentType: string;
    sizeBytes: number;
};

export type MediaProcessingJobName = 'process-media';
