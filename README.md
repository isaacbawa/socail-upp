# ClipStream Pro | Content Distribution Platform

ClipStream Pro is a distribution-first platform for controlled content repurposing and measurable creator distribution.

## Core Objective

Enable controlled, scalable redistribution of content through many independent creators while preserving strict attribution and payment readiness.

## Implemented Lifecycle

The current implementation enforces the core system flow:

1. Owner creates a campaign with content, rules, limits, duration, and fee.
2. Campaign is activated only after explicit payment activation event.
3. Distributor joins campaign from active feed.
4. Distributor creates a clip asset under campaign rule enforcement.
5. Distributor submits platform post URL.
6. System stores metrics snapshots and attribution records.

## Production Architecture (Current)

- Next.js 15 App Router
- TypeScript strict mode
- Tailwind CSS + reusable UI primitives
- API route contracts with Zod validation
- Neon PostgreSQL + Drizzle ORM schema and migrations
- Clerk authentication and route protection middleware
- Google Drive OAuth + in-app clip uploads into the owner's Drive account
- Stripe and Paystack payment initialization + webhook confirmation
- Rule-enforced workflow service and attribution tracking
- BullMQ + Redis queue orchestration for tracking scheduler and ingestion workers
- Tracking windows: 30-minute early cadence, 6-hour active cadence, daily post-campaign cadence
- Exponential retry/backoff with persisted tracking job audit states
- Queue health API and dashboard for ingestion/scheduler/dead-letter observability
- Dead-letter queue capture and replay flow for terminal ingestion failures
- Provider-specific throttling policies for TikTok, Instagram, and YouTube Shorts adapters
- Queue latency SLO alerting and threshold-driven warning/critical signals
- Provider circuit-breakers (closed/open/half-open) with Redis-backed state
- Automatic dead-letter replay policy with max-attempt and replay-window enforcement

## API Surface

- `GET /api/campaigns?status=ACTIVE`
- `POST /api/campaigns`
- `GET /api/campaigns/:id`
- `POST /api/campaigns/:id/activate`
- `POST /api/campaigns/:id/join`
- `POST /api/campaigns/:id/clips`
- `POST /api/campaigns/:id/submissions`
- `POST /api/metrics`
- `GET /api/stats`
- `GET /api/google-drive/connection`
- `GET /api/google-drive/oauth/start`
- `GET /api/google-drive/oauth/callback`
- `POST /api/google-drive/folders`
- `POST /api/payments/initialize`
- `POST /api/webhooks/stripe`
- `POST /api/webhooks/paystack`
- `POST /api/jobs/schedule-tracking`
- `GET /api/jobs/health`
- `GET /api/jobs/dead-letter`
- `POST /api/jobs/dead-letter/replay`
- `POST /api/jobs/dead-letter/auto-replay`

## Queue Workers

```bash
npm run jobs:worker:scheduler
npm run jobs:worker:tracking
```

Manual scheduler tick:

```bash
npm run jobs:schedule:tick
```

## Database Migrations

```bash
npm run db:migrate
```

Schema source: `src/server/db/schema.ts`  
Initial migration: `drizzle/0000_phase2_schema.sql`

## Development

```bash
npm install
npm run dev
```

App runs on [http://localhost:9002](http://localhost:9002).

## Notes

- Primary KPI is views.
- Attribution records are append-only by metrics snapshot.
- Campaign rules are enforced during clip creation and submission.
- Owner-uploaded campaign clips are stored in Google Drive and persisted as campaign assets in the database.
- Campaign activation requires a confirmed payment event.
- All campaign, clip, submission, metric, and payment records are relationally linked for audit-safe traceability.
- Queue job lifecycle is stored in `tracking_jobs` (`SCHEDULED` -> `STARTED` -> `SUCCEEDED`/`RETRYING`/`FAILED`).
- Metrics ingestion retries up to 8 attempts with exponential backoff (base 30 seconds).
- Terminal ingestion failures are copied into the `metrics-dead-letter` queue for operator replay.
- Throttling and retry policy is provider-specific in `src/server/tracking/throttle.ts`.
- Circuit breaker state is provider-specific and persisted in Redis keys under `breaker:provider:*`.
- SLO alerts are emitted from `src/server/queue/slo-alerts.ts` and returned in `/api/jobs/health`.
