CREATE TYPE "public"."campaign_status" AS ENUM('DRAFT', 'PAID', 'ACTIVE', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."content_input_type" AS ENUM('UPLOAD', 'EXTERNAL_LINK');--> statement-breakpoint
CREATE TYPE "public"."participation_status" AS ENUM('JOINED', 'CLIP_CREATED', 'SUBMITTED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."payment_provider" AS ENUM('STRIPE', 'PAYSTACK');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('PENDING', 'CONFIRMED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."platform" AS ENUM('TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('PENDING_VALIDATION', 'VALIDATED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."tracking_job_status" AS ENUM('SCHEDULED', 'STARTED', 'SUCCEEDED', 'FAILED', 'RETRYING');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('OWNER', 'DISTRIBUTOR', 'ADMIN');--> statement-breakpoint
CREATE TABLE "attribution_records" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"distributor_user_id" text NOT NULL,
	"submission_id" text NOT NULL,
	"latest_views" integer NOT NULL,
	"latest_likes" integer,
	"latest_comments" integer,
	"payout_eligible" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attribution_records_submission_id_unique" UNIQUE("submission_id")
);
--> statement-breakpoint
CREATE TABLE "campaign_participants" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"distributor_user_id" text NOT NULL,
	"status" "participation_status" DEFAULT 'JOINED' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "campaign_distributor_unique" UNIQUE("campaign_id","distributor_user_id")
);
--> statement-breakpoint
CREATE TABLE "campaign_rules" (
	"campaign_id" text PRIMARY KEY NOT NULL,
	"clip_only" boolean DEFAULT true NOT NULL,
	"captions_allowed" boolean NOT NULL,
	"voiceover_allowed" boolean NOT NULL,
	"overlay_text_allowed" boolean NOT NULL,
	"reaction_allowed" boolean NOT NULL,
	"allowed_platforms" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"content_input_type" "content_input_type" NOT NULL,
	"content_url" text NOT NULL,
	"max_distributors" integer NOT NULL,
	"joined_distributors" integer DEFAULT 0 NOT NULL,
	"duration_days" integer NOT NULL,
	"fee_amount" integer NOT NULL,
	"currency" text NOT NULL,
	"status" "campaign_status" DEFAULT 'DRAFT' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "clip_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"distributor_user_id" text NOT NULL,
	"source_content_url" text NOT NULL,
	"clip_url" text NOT NULL,
	"ratio" text DEFAULT '9:16' NOT NULL,
	"duration_seconds" integer NOT NULL,
	"has_voiceover" boolean NOT NULL,
	"has_reaction_overlay" boolean NOT NULL,
	"has_text_overlay" boolean NOT NULL,
	"captions" jsonb NOT NULL,
	"compliance_passed" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" text PRIMARY KEY NOT NULL,
	"payment_id" text NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"owner_user_id" text NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"provider_reference" text NOT NULL,
	"amount" integer NOT NULL,
	"currency" text NOT NULL,
	"status" "payment_status" DEFAULT 'PENDING' NOT NULL,
	"metadata" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	CONSTRAINT "provider_reference_unique" UNIQUE("provider","provider_reference")
);
--> statement-breakpoint
CREATE TABLE "submission_metrics" (
	"id" text PRIMARY KEY NOT NULL,
	"submission_id" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"views" integer NOT NULL,
	"likes" integer,
	"comments" integer
);
--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" text PRIMARY KEY NOT NULL,
	"campaign_id" text NOT NULL,
	"distributor_user_id" text NOT NULL,
	"clip_asset_id" text NOT NULL,
	"platform" "platform" NOT NULL,
	"post_url" text NOT NULL,
	"status" "submission_status" DEFAULT 'PENDING_VALIDATION' NOT NULL,
	"tracking_next_run_at" timestamp with time zone,
	"tracking_last_run_at" timestamp with time zone,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_post_unique" UNIQUE("platform","post_url")
);
--> statement-breakpoint
CREATE TABLE "tracking_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"submission_id" text NOT NULL,
	"campaign_id" text NOT NULL,
	"status" "tracking_job_status" NOT NULL,
	"queue_job_id" text,
	"attempts_made" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"error_message" text,
	"scheduled_for" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"role" "user_role" DEFAULT 'DISTRIBUTOR' NOT NULL,
	"email" text,
	"display_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_user_id_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
ALTER TABLE "attribution_records" ADD CONSTRAINT "attribution_records_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attribution_records" ADD CONSTRAINT "attribution_records_distributor_user_id_users_id_fk" FOREIGN KEY ("distributor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attribution_records" ADD CONSTRAINT "attribution_records_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_participants" ADD CONSTRAINT "campaign_participants_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_participants" ADD CONSTRAINT "campaign_participants_distributor_user_id_users_id_fk" FOREIGN KEY ("distributor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_rules" ADD CONSTRAINT "campaign_rules_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clip_assets" ADD CONSTRAINT "clip_assets_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clip_assets" ADD CONSTRAINT "clip_assets_distributor_user_id_users_id_fk" FOREIGN KEY ("distributor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submission_metrics" ADD CONSTRAINT "submission_metrics_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_distributor_user_id_users_id_fk" FOREIGN KEY ("distributor_user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_clip_asset_id_clip_assets_id_fk" FOREIGN KEY ("clip_asset_id") REFERENCES "public"."clip_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_jobs" ADD CONSTRAINT "tracking_jobs_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_jobs" ADD CONSTRAINT "tracking_jobs_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;