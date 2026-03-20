CREATE TYPE user_role AS ENUM ('OWNER', 'DISTRIBUTOR', 'ADMIN');
CREATE TYPE campaign_status AS ENUM ('DRAFT', 'PAID', 'ACTIVE', 'COMPLETED');
CREATE TYPE participation_status AS ENUM ('JOINED', 'CLIP_CREATED', 'SUBMITTED', 'COMPLETED');
CREATE TYPE submission_status AS ENUM ('PENDING_VALIDATION', 'VALIDATED', 'REJECTED');
CREATE TYPE content_input_type AS ENUM ('UPLOAD', 'EXTERNAL_LINK');
CREATE TYPE platform AS ENUM ('TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS');
CREATE TYPE payment_provider AS ENUM ('STRIPE', 'PAYSTACK');
CREATE TYPE payment_status AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  clerk_user_id TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'DISTRIBUTOR',
  email TEXT,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  content_input_type content_input_type NOT NULL,
  content_url TEXT NOT NULL,
  max_distributors INTEGER NOT NULL,
  joined_distributors INTEGER NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL,
  fee_amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  status campaign_status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ
);

CREATE TABLE campaign_rules (
  campaign_id TEXT PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE,
  clip_only BOOLEAN NOT NULL DEFAULT TRUE,
  captions_allowed BOOLEAN NOT NULL,
  voiceover_allowed BOOLEAN NOT NULL,
  overlay_text_allowed BOOLEAN NOT NULL,
  reaction_allowed BOOLEAN NOT NULL,
  allowed_platforms JSONB NOT NULL
);

CREATE TABLE campaign_participants (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  distributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status participation_status NOT NULL DEFAULT 'JOINED',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT campaign_distributor_unique UNIQUE (campaign_id, distributor_user_id)
);

CREATE TABLE clip_assets (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  distributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  source_content_url TEXT NOT NULL,
  clip_url TEXT NOT NULL,
  ratio TEXT NOT NULL DEFAULT '9:16',
  duration_seconds INTEGER NOT NULL,
  has_voiceover BOOLEAN NOT NULL,
  has_reaction_overlay BOOLEAN NOT NULL,
  has_text_overlay BOOLEAN NOT NULL,
  captions JSONB NOT NULL,
  compliance_passed BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE submissions (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  distributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  clip_asset_id TEXT NOT NULL REFERENCES clip_assets(id) ON DELETE RESTRICT,
  platform platform NOT NULL,
  post_url TEXT NOT NULL,
  status submission_status NOT NULL DEFAULT 'PENDING_VALIDATION',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT platform_post_unique UNIQUE (platform, post_url)
);

CREATE TABLE submission_metrics (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  views INTEGER NOT NULL,
  likes INTEGER,
  comments INTEGER
);

CREATE TABLE attribution_records (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  distributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(id) ON DELETE CASCADE,
  latest_views INTEGER NOT NULL,
  latest_likes INTEGER,
  latest_comments INTEGER,
  payout_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE RESTRICT,
  owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  provider payment_provider NOT NULL,
  provider_reference TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL,
  status payment_status NOT NULL DEFAULT 'PENDING',
  metadata JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  CONSTRAINT provider_reference_unique UNIQUE (provider, provider_reference)
);

CREATE TABLE payment_events (
  id TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  provider payment_provider NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
