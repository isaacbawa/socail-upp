import { Queue } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';
import {
    DeadLetterJobData,
    DeadLetterJobName,
    MediaProcessingJobData,
    MediaProcessingJobName,
    MetricsIngestionJobData,
    MetricsIngestionJobName,
    SchedulerJobData,
    SchedulerJobName,
} from '@/server/queue/types';

export const QUEUE_NAMES = {
    METRICS_INGESTION: 'metrics-ingestion',
    TRACKING_SCHEDULER: 'tracking-scheduler',
    METRICS_DEAD_LETTER: 'metrics-dead-letter',
    MEDIA_PROCESSING: 'media-processing',
} as const;

export const JOB_NAMES = {
    METRICS_INGESTION: 'ingest-submission',
    METRICS_DEAD_LETTER: 'ingest-dead-letter',
    TRACKING_SCHEDULER_TICK: 'schedule-tick',
    MEDIA_PROCESSING: 'process-media',
} as const;

export const metricsIngestionQueue = new Queue<MetricsIngestionJobData, void, MetricsIngestionJobName>(QUEUE_NAMES.METRICS_INGESTION, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 8,
        backoff: {
            type: 'exponential',
            delay: 30_000,
        },
        removeOnComplete: 1000,
        removeOnFail: 5000,
    },
});

export const trackingSchedulerQueue = new Queue<SchedulerJobData, void, SchedulerJobName>(QUEUE_NAMES.TRACKING_SCHEDULER, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 5,
        backoff: {
            type: 'exponential',
            delay: 15_000,
        },
        removeOnComplete: 500,
        removeOnFail: 2000,
    },
});

export const metricsDeadLetterQueue = new Queue<DeadLetterJobData, void, DeadLetterJobName>(QUEUE_NAMES.METRICS_DEAD_LETTER, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 1,
        removeOnComplete: 2000,
        removeOnFail: 10000,
    },
});

export const mediaProcessingQueue = new Queue<MediaProcessingJobData, void, MediaProcessingJobName>(QUEUE_NAMES.MEDIA_PROCESSING, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 15_000,
        },
        removeOnComplete: 2000,
        removeOnFail: 5000,
    },
});
