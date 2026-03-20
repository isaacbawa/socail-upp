import { JOB_NAMES, trackingSchedulerQueue } from '@/server/queue/queues';

async function main() {
    const job = await trackingSchedulerQueue.add(JOB_NAMES.TRACKING_SCHEDULER_TICK, {
        trigger: 'MANUAL',
        requestedAt: new Date().toISOString(),
    });

    console.log(`[schedule-tick] enqueued scheduler job ${job.id}`);
    process.exit(0);
}

main().catch((error) => {
    console.error('[schedule-tick] failed to enqueue scheduler tick', error);
    process.exit(1);
});
