ALTER TABLE "campaigns"
ADD COLUMN "storage_folder_id" text,
ADD COLUMN "storage_folder_name" text;

CREATE TABLE "google_drive_connections" (
    "id" text PRIMARY KEY NOT NULL,
    "user_id" text NOT NULL,
    "google_user_id" text NOT NULL,
    "google_email" text,
    "encrypted_access_token" text NOT NULL,
    "encrypted_refresh_token" text NOT NULL,
    "scope" text NOT NULL,
    "token_type" text DEFAULT 'Bearer' NOT NULL,
    "expires_at" timestamp with time zone,
    "app_folder_id" text,
    "app_folder_name" text DEFAULT 'SocialUpp Campaign Assets' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "google_drive_connections_user_id_unique" UNIQUE("user_id"),
    CONSTRAINT "google_drive_connections_google_user_unique" UNIQUE("google_user_id")
);

ALTER TABLE "google_drive_connections"
ADD CONSTRAINT "google_drive_connections_user_id_users_id_fk"
FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

CREATE TABLE "campaign_content_assets" (
    "id" text PRIMARY KEY NOT NULL,
    "campaign_id" text NOT NULL,
    "owner_user_id" text NOT NULL,
    "media_ref" text NOT NULL,
    "drive_file_id" text NOT NULL,
    "drive_folder_id" text,
    "file_name" text NOT NULL,
    "mime_type" text NOT NULL,
    "size_bytes" integer,
    "web_view_link" text,
    "web_content_link" text,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "campaign_content_assets_media_ref_unique" UNIQUE("media_ref"),
    CONSTRAINT "campaign_content_assets_drive_file_id_unique" UNIQUE("drive_file_id")
);

ALTER TABLE "campaign_content_assets"
ADD CONSTRAINT "campaign_content_assets_campaign_id_campaigns_id_fk"
FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "campaign_content_assets"
ADD CONSTRAINT "campaign_content_assets_owner_user_id_users_id_fk"
FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
