import {
    boolean,
    integer,
    jsonb,
    pgEnum,
    pgTable,
    text,
    timestamp,
    unique,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['OWNER', 'DISTRIBUTOR', 'ADMIN']);
export const campaignStatusEnum = pgEnum('campaign_status', ['DRAFT', 'PAID', 'ACTIVE', 'COMPLETED']);
export const participationStatusEnum = pgEnum('participation_status', ['JOINED', 'CLIP_CREATED', 'SUBMITTED', 'COMPLETED']);
export const submissionStatusEnum = pgEnum('submission_status', ['PENDING_VALIDATION', 'VALIDATED', 'REJECTED']);
export const contentInputTypeEnum = pgEnum('content_input_type', ['UPLOAD', 'EXTERNAL_LINK']);
export const platformEnum = pgEnum('platform', ['TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS', 'FACEBOOK']);
export const paymentProviderEnum = pgEnum('payment_provider', ['STRIPE', 'PAYSTACK']);
export const paymentStatusEnum = pgEnum('payment_status', ['PENDING', 'CONFIRMED', 'FAILED']);
export const trackingJobStatusEnum = pgEnum('tracking_job_status', ['SCHEDULED', 'STARTED', 'SUCCEEDED', 'FAILED', 'RETRYING']);
export const pricingTierEnum = pgEnum('pricing_tier', ['TIER_1', 'TIER_2', 'TIER_3']);

export const users = pgTable('users', {
    id: text('id').primaryKey(),
    clerkUserId: text('clerk_user_id').notNull().unique(),
    role: userRoleEnum('role').notNull().default('DISTRIBUTOR'),
    email: text('email'),
    displayName: text('display_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const googleDriveConnections = pgTable(
    'google_drive_connections',
    {
        id: text('id').primaryKey(),
        userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }).unique(),
        googleUserId: text('google_user_id').notNull(),
        googleEmail: text('google_email'),
        encryptedAccessToken: text('encrypted_access_token').notNull(),
        encryptedRefreshToken: text('encrypted_refresh_token').notNull(),
        scope: text('scope').notNull(),
        tokenType: text('token_type').notNull().default('Bearer'),
        expiresAt: timestamp('expires_at', { withTimezone: true }),
        appFolderId: text('app_folder_id'),
        appFolderName: text('app_folder_name').notNull().default('SocialUpp Campaign Assets'),
        createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
        googleUserUnique: unique('google_drive_connections_google_user_unique').on(table.googleUserId),
    }),
);

export const campaigns = pgTable('campaigns', {
    id: text('id').primaryKey(),
    ownerUserId: text('owner_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    contentInputType: contentInputTypeEnum('content_input_type').notNull(),
    contentUrl: text('content_url').notNull(),
    maxDistributors: integer('max_distributors').notNull(),
    joinedDistributors: integer('joined_distributors').notNull().default(0),
    durationDays: integer('duration_days').notNull(),
    feeAmount: integer('fee_amount').notNull(),
    currency: text('currency').notNull(),
    status: campaignStatusEnum('status').notNull().default('DRAFT'),
    storageFolderId: text('storage_folder_id'),
    storageFolderName: text('storage_folder_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    // Pricing tier system for big creators
    pricingTier: pricingTierEnum('pricing_tier').notNull().default('TIER_1'),
    // Selected add-ons: comma-separated or JSONB array of add-on IDs
    selectedAddOns: jsonb('selected_add_ons').notNull().default([]).$type<string[]>(),
    // Distributor payout rate in GH₵ per 1000 views (minimum 5)
    payoutRatePerThousandViews: integer('payout_rate_per_thousand_views').notNull().default(5),
});

export const campaignContentAssets = pgTable('campaign_content_assets', {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
    ownerUserId: text('owner_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    mediaRef: text('media_ref').notNull().unique(),
    driveFileId: text('drive_file_id').notNull().unique(),
    driveFolderId: text('drive_folder_id'),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes'),
    webViewLink: text('web_view_link'),
    webContentLink: text('web_content_link'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const campaignRules = pgTable('campaign_rules', {
    campaignId: text('campaign_id').primaryKey().references(() => campaigns.id, { onDelete: 'cascade' }),
    clipOnly: boolean('clip_only').notNull().default(true),
    captionsAllowed: boolean('captions_allowed').notNull(),
    voiceoverAllowed: boolean('voiceover_allowed').notNull(),
    overlayTextAllowed: boolean('overlay_text_allowed').notNull(),
    reactionAllowed: boolean('reaction_allowed').notNull(),
    allowedPlatforms: jsonb('allowed_platforms').notNull().$type<Array<'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'>>(),
});

export const campaignParticipants = pgTable(
    'campaign_participants',
    {
        id: text('id').primaryKey(),
        campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
        distributorUserId: text('distributor_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
        status: participationStatusEnum('status').notNull().default('JOINED'),
        joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
        campaignDistributorUnique: unique('campaign_distributor_unique').on(table.campaignId, table.distributorUserId),
    }),
);

export const clipAssets = pgTable('clip_assets', {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
    distributorUserId: text('distributor_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
    sourceContentUrl: text('source_content_url').notNull(),
    clipUrl: text('clip_url').notNull(),
    ratio: text('ratio').notNull().default('9:16'),
    durationSeconds: integer('duration_seconds').notNull(),
    hasVoiceover: boolean('has_voiceover').notNull(),
    hasReactionOverlay: boolean('has_reaction_overlay').notNull(),
    hasTextOverlay: boolean('has_text_overlay').notNull(),
    captions: jsonb('captions').notNull().$type<string[]>(),
    compliancePassed: boolean('compliance_passed').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const submissions = pgTable(
    'submissions',
    {
        id: text('id').primaryKey(),
        campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
        distributorUserId: text('distributor_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
        clipAssetId: text('clip_asset_id').notNull().references(() => clipAssets.id, { onDelete: 'restrict' }),
        platform: platformEnum('platform').notNull(),
        postUrl: text('post_url').notNull(),
        status: submissionStatusEnum('status').notNull().default('PENDING_VALIDATION'),
        trackingNextRunAt: timestamp('tracking_next_run_at', { withTimezone: true }),
        trackingLastRunAt: timestamp('tracking_last_run_at', { withTimezone: true }),
        submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
        platformPostUnique: unique('platform_post_unique').on(table.platform, table.postUrl),
    }),
);

export const submissionMetrics = pgTable('submission_metrics', {
    id: text('id').primaryKey(),
    submissionId: text('submission_id').notNull().references(() => submissions.id, { onDelete: 'cascade' }),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
    views: integer('views').notNull(),
    likes: integer('likes'),
    comments: integer('comments'),
});

export const attributionRecords = pgTable('attribution_records', {
    id: text('id').primaryKey(),
    campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
    distributorUserId: text('distributor_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
    submissionId: text('submission_id').notNull().unique().references(() => submissions.id, { onDelete: 'cascade' }),
    latestViews: integer('latest_views').notNull(),
    latestLikes: integer('latest_likes'),
    latestComments: integer('latest_comments'),
    // Payout calculation fields
    payoutRatePerThousandViews: integer('payout_rate_per_thousand_views').notNull(),
    calculatedPayout: integer('calculated_payout').notNull().default(0), // In cents (GH₵ * 100)
    payoutEligible: boolean('payout_eligible').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable(
    'payments',
    {
        id: text('id').primaryKey(),
        campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'restrict' }),
        ownerUserId: text('owner_user_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
        provider: paymentProviderEnum('provider').notNull(),
        providerReference: text('provider_reference').notNull(),
        amount: integer('amount').notNull(),
        currency: text('currency').notNull(),
        status: paymentStatusEnum('status').notNull().default('PENDING'),
        metadata: jsonb('metadata').notNull().$type<Record<string, unknown>>(),
        createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
        confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    },
    (table) => ({
        providerReferenceUnique: unique('provider_reference_unique').on(table.provider, table.providerReference),
    }),
);

export const paymentEvents = pgTable('payment_events', {
    id: text('id').primaryKey(),
    paymentId: text('payment_id').notNull().references(() => payments.id, { onDelete: 'cascade' }),
    provider: paymentProviderEnum('provider').notNull(),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').notNull().$type<Record<string, unknown>>(),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
});

export const trackingJobs = pgTable('tracking_jobs', {
    id: text('id').primaryKey(),
    submissionId: text('submission_id').notNull().references(() => submissions.id, { onDelete: 'cascade' }),
    campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
    status: trackingJobStatusEnum('status').notNull(),
    queueJobId: text('queue_job_id'),
    attemptsMade: integer('attempts_made').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    errorMessage: text('error_message'),
    scheduledFor: timestamp('scheduled_for', { withTimezone: true }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const distributorEarnings = pgTable(
    'distributor_earnings',
    {
        id: text('id').primaryKey(),
        distributorUserId: text('distributor_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
        campaignId: text('campaign_id').notNull().references(() => campaigns.id, { onDelete: 'cascade' }),
        totalViewsTracked: integer('total_views_tracked').notNull().default(0),
        totalEarnings: integer('total_earnings').notNull().default(0), // In cents (GH₵ * 100)
        payoutStatus: text('payout_status').notNull().default('PENDING'), // PENDING, COMPLETED
        createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => ({
        distributorCampaignUnique: unique('distributor_campaign_earnings_unique').on(table.distributorUserId, table.campaignId),
    }),
);
