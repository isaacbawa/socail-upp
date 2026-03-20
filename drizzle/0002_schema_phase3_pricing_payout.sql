-- Add Facebook to platform enum
ALTER TYPE platform ADD VALUE 'FACEBOOK' IF NOT EXISTS;

-- Add pricing tier enum
CREATE TYPE pricing_tier AS ENUM ('TIER_1', 'TIER_2', 'TIER_3');

-- Update campaigns table with pricing tier and payout fields
ALTER TABLE campaigns
  ADD COLUMN pricing_tier pricing_tier NOT NULL DEFAULT 'TIER_1',
  ADD COLUMN selected_add_ons JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN payout_rate_per_thousand_views INTEGER NOT NULL DEFAULT 5;

-- Update attribution_records table with payout calculation fields
ALTER TABLE attribution_records
  ADD COLUMN payout_rate_per_thousand_views INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN calculated_payout INTEGER NOT NULL DEFAULT 0;

-- Create distributor_earnings table
CREATE TABLE distributor_earnings (
  id TEXT PRIMARY KEY,
  distributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  total_views_tracked INTEGER NOT NULL DEFAULT 0,
  total_earnings INTEGER NOT NULL DEFAULT 0,
  payout_status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (distributor_user_id, campaign_id)
);

-- Create index for efficient earnings lookup
CREATE INDEX distributor_earnings_distributor_idx ON distributor_earnings (distributor_user_id);
CREATE INDEX distributor_earnings_campaign_idx ON distributor_earnings (campaign_id);
