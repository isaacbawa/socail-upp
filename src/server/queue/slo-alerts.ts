import { Queue } from 'bullmq';
import { metricsDeadLetterQueue, metricsIngestionQueue, trackingSchedulerQueue } from '@/server/queue/queues';

type Severity = 'INFO' | 'WARN' | 'CRITICAL';

export type QueueSloAlert = {
    code: string;
    severity: Severity;
    message: string;
    queue: 'metrics-ingestion' | 'tracking-scheduler' | 'metrics-dead-letter';
    observedValue: number;
    threshold: number;
};

const SLO_THRESHOLDS = {
    metricsIngestionWaitingMs: Number(process.env.SLO_METRICS_INGESTION_WAITING_MS ?? 10 * 60 * 1000),
    trackingSchedulerWaitingMs: Number(process.env.SLO_TRACKING_SCHEDULER_WAITING_MS ?? 5 * 60 * 1000),
    deadLetterCountWarn: Number(process.env.SLO_DEAD_LETTER_COUNT_WARN ?? 5),
    deadLetterCountCritical: Number(process.env.SLO_DEAD_LETTER_COUNT_CRITICAL ?? 20),
    ingestionFailedWarn: Number(process.env.SLO_INGESTION_FAILED_WARN ?? 20),
} as const;

async function getOldestWaitingLatencyMs(queue: Queue): Promise<number> {
    const jobs = await queue.getJobs(['waiting', 'delayed'], 0, 0, true);
    const oldest = jobs[0];
    if (!oldest) return 0;

    return Date.now() - oldest.timestamp;
}

export async function getQueueSloAlerts(): Promise<QueueSloAlert[]> {
    const alerts: QueueSloAlert[] = [];

    const [
        ingestionWaitingLatencyMs,
        schedulerWaitingLatencyMs,
        ingestionCounts,
        deadLetterCounts,
    ] = await Promise.all([
        getOldestWaitingLatencyMs(metricsIngestionQueue),
        getOldestWaitingLatencyMs(trackingSchedulerQueue),
        metricsIngestionQueue.getJobCounts('failed'),
        metricsDeadLetterQueue.getJobCounts('waiting', 'active', 'delayed', 'failed'),
    ]);

    if (ingestionWaitingLatencyMs > SLO_THRESHOLDS.metricsIngestionWaitingMs) {
        alerts.push({
            code: 'SLO_INGESTION_WAIT_LATENCY',
            severity: 'CRITICAL',
            message: 'Metrics ingestion queue waiting latency exceeded SLO threshold.',
            queue: 'metrics-ingestion',
            observedValue: ingestionWaitingLatencyMs,
            threshold: SLO_THRESHOLDS.metricsIngestionWaitingMs,
        });
    }

    if (schedulerWaitingLatencyMs > SLO_THRESHOLDS.trackingSchedulerWaitingMs) {
        alerts.push({
            code: 'SLO_SCHEDULER_WAIT_LATENCY',
            severity: 'WARN',
            message: 'Tracking scheduler queue waiting latency exceeded SLO threshold.',
            queue: 'tracking-scheduler',
            observedValue: schedulerWaitingLatencyMs,
            threshold: SLO_THRESHOLDS.trackingSchedulerWaitingMs,
        });
    }

    const deadLetterActiveTotal =
        (deadLetterCounts.waiting ?? 0) +
        (deadLetterCounts.active ?? 0) +
        (deadLetterCounts.delayed ?? 0) +
        (deadLetterCounts.failed ?? 0);

    if (deadLetterActiveTotal >= SLO_THRESHOLDS.deadLetterCountCritical) {
        alerts.push({
            code: 'SLO_DEAD_LETTER_BACKLOG_CRITICAL',
            severity: 'CRITICAL',
            message: 'Dead-letter backlog reached critical threshold.',
            queue: 'metrics-dead-letter',
            observedValue: deadLetterActiveTotal,
            threshold: SLO_THRESHOLDS.deadLetterCountCritical,
        });
    } else if (deadLetterActiveTotal >= SLO_THRESHOLDS.deadLetterCountWarn) {
        alerts.push({
            code: 'SLO_DEAD_LETTER_BACKLOG_WARN',
            severity: 'WARN',
            message: 'Dead-letter backlog exceeded warning threshold.',
            queue: 'metrics-dead-letter',
            observedValue: deadLetterActiveTotal,
            threshold: SLO_THRESHOLDS.deadLetterCountWarn,
        });
    }

    if ((ingestionCounts.failed ?? 0) >= SLO_THRESHOLDS.ingestionFailedWarn) {
        alerts.push({
            code: 'SLO_INGESTION_FAILED_WARN',
            severity: 'WARN',
            message: 'Metrics ingestion failed-job count exceeded warning threshold.',
            queue: 'metrics-ingestion',
            observedValue: ingestionCounts.failed ?? 0,
            threshold: SLO_THRESHOLDS.ingestionFailedWarn,
        });
    }

    return alerts;
}
