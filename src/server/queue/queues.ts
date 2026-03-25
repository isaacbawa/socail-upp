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

let isInitialized = false;

const createQueue = <T, R = void, N extends string = string>(
    name: string,
    opts: { attempts: number; backoff?: { type: string; delay: number }; removeOnComplete: number; removeOnFail: number },
) => {
    return new Queue<T, R, N>(name, {
        connection: redisConnection,
        defaultJobOptions: opts,
    });
};

// Initialize queues lazily on first access
let metricsIngestionQueueInstance: Queue<MetricsIngestionJobData, void, MetricsIngestionJobName> | null = null;
let trackingSchedulerQueueInstance: Queue<SchedulerJobData, void, SchedulerJobName> | null = null;
let metricsDeadLetterQueueInstance: Queue<DeadLetterJobData, void, DeadLetterJobName> | null = null;
let mediaProcessingQueueInstance: Queue<MediaProcessingJobData, void, MediaProcessingJobName> | null = null;

export const metricsIngestionQueue = new Proxy(
    {} as Queue<MetricsIngestionJobData, void, MetricsIngestionJobName>,
    {
        get() {
            if (!metricsIngestionQueueInstance) {
                try {
                    metricsIngestionQueueInstance = createQueue<MetricsIngestionJobData, void, MetricsIngestionJobName>(
                        QUEUE_NAMES.METRICS_INGESTION,
                        {
                            attempts: 8,
                            backoff: { type: 'exponential', delay: 30_000 },
                            removeOnComplete: 1000,
                            removeOnFail: 5000,
                        },
                    );
                } catch (error) {
                    console.error('[queue] Failed to initialize metricsIngestionQueue:', error);
                    throw error;
                }
            }
            return metricsIngestionQueueInstance;
        },
    },
) as any;

export const trackingSchedulerQueue = new Proxy(
    {} as Queue<SchedulerJobData, void, SchedulerJobName>,
    {
        get() {
            if (!trackingSchedulerQueueInstance) {
                try {
                    trackingSchedulerQueueInstance = createQueue<SchedulerJobData, void, SchedulerJobName>(
                        QUEUE_NAMES.TRACKING_SCHEDULER,
                        {
                            attempts: 5,
                            backoff: { type: 'exponential', delay: 15_000 },
                            removeOnComplete: 500,
                            removeOnFail: 2000,
                        },
                    );
                } catch (error) {
                    console.error('[queue] Failed to initialize trackingSchedulerQueue:', error);
                    throw error;
                }
            }
            return trackingSchedulerQueueInstance;
        },
    },
) as any;

export const metricsDeadLetterQueue = new Proxy(
    {} as Queue<DeadLetterJobData, void, DeadLetterJobName>,
    {
        get() {
            if (!metricsDeadLetterQueueInstance) {
                try {
                    metricsDeadLetterQueueInstance = createQueue<DeadLetterJobData, void, DeadLetterJobName>(
                        QUEUE_NAMES.METRICS_DEAD_LETTER,
                        {
                            attempts: 1,
                            removeOnComplete: 2000,
                            removeOnFail: 10000,
                        },
                    );
                } catch (error) {
                    console.error('[queue] Failed to initialize metricsDeadLetterQueue:', error);
                    throw error;
                }
            }
            return metricsDeadLetterQueueInstance;
        },
    },
) as any;

export const mediaProcessingQueue = new Proxy(
    {} as Queue<MediaProcessingJobData, void, MediaProcessingJobName>,
    {
        get() {
            if (!mediaProcessingQueueInstance) {
                try {
                    mediaProcessingQueueInstance = createQueue<MediaProcessingJobData, void, MediaProcessingJobName>(
                        QUEUE_NAMES.MEDIA_PROCESSING,
                        {
                            attempts: 3,
                            backoff: { type: 'exponential', delay: 15_000 },
                            removeOnComplete: 2000,
                            removeOnFail: 5000,
                        },
                    );
                } catch (error) {
                    console.error('[queue] Failed to initialize mediaProcessingQueue:', error);
                    throw error;
                }
            }
            return mediaProcessingQueueInstance;
        },
    },
) as any;
