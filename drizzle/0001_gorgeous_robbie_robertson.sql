CREATE TYPE "public"."pricing_tier" AS ENUM('TIER_1', 'TIER_2', 'TIER_3');--> statement-breakpoint
ALTER TYPE "public"."platform" ADD VALUE 'FACEBOOK';--> statement-breakpoint
CREATE TABLE "distributor_earnings" (
	"id" text PRIMARY KEY NOT NULL,
	"distributor_user_id" text NOT NULL,
	"campaign_id" text NOT NULL,
	"total_views_tracked" integer DEFAULT 0 NOT NULL,
	"total_earnings" integer DEFAULT 0 NOT NULL,
	"payout_status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "distributor_campaign_earnings_unique" UNIQUE("distributor_user_id","campaign_id")
);
--> statement-breakpoint
ALTER TABLE "attribution_records" ADD COLUMN "payout_rate_per_thousand_views" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "attribution_records" ADD COLUMN "calculated_payout" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "pricing_tier" "pricing_tier" DEFAULT 'TIER_1' NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "selected_add_ons" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN "payout_rate_per_thousand_views" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "distributor_earnings" ADD CONSTRAINT "distributor_earnings_distributor_user_id_users_id_fk" FOREIGN KEY ("distributor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributor_earnings" ADD CONSTRAINT "distributor_earnings_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;