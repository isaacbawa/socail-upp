export type UserRole = 'OWNER' | 'DISTRIBUTOR' | 'ADMIN';

export type CampaignStatus = 'DRAFT' | 'PAID' | 'ACTIVE' | 'COMPLETED';
export type ParticipationStatus = 'JOINED' | 'CLIP_CREATED' | 'SUBMITTED' | 'COMPLETED';
export type SubmissionStatus = 'PENDING_VALIDATION' | 'VALIDATED' | 'REJECTED';
export type ContentInputType = 'UPLOAD' | 'EXTERNAL_LINK';
export type Platform = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';

export interface CampaignContentAsset {
  id?: string;
  mediaRef: string;
  driveFileId: string;
  driveFolderId: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  webViewLink: string | null;
  webContentLink: string | null;
  createdAt?: string;
}

export interface CampaignRules {
  clipOnly: boolean;
  captionsAllowed: boolean;
  voiceoverAllowed: boolean;
  overlayTextAllowed: boolean;
  reactionAllowed: boolean;
  allowedPlatforms: Platform[];
}

export interface Campaign {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  contentInputType: ContentInputType;
  contentUrl: string;
  contentAssets?: CampaignContentAsset[];
  storageFolderId?: string | null;
  storageFolderName?: string | null;
  rules: CampaignRules;
  maxDistributors: number;
  joinedDistributors: number;
  durationDays: number;
  feeAmount: number;
  currency: 'USD' | 'NGN' | 'GHS';
  pricingTier: 'TIER_1' | 'TIER_2' | 'TIER_3';
  selectedAddOns: Array<'LIGHT_BOOST' | 'MEDIUM_BOOST' | 'AGGRESSIVE_BOOST'>;
  payoutRatePerThousandViews: number;
  status: CampaignStatus;
  createdAt: string;
  startsAt: string | null;
  endsAt: string | null;
}

export interface CampaignParticipant {
  id: string;
  campaignId: string;
  distributorId: string;
  status: ParticipationStatus;
  joinedAt: string;
  updatedAt: string;
}

export interface ClipAsset {
  id: string;
  campaignId: string;
  distributorId: string;
  sourceContentUrl: string;
  clipUrl: string;
  ratio: '9:16';
  durationSeconds: number;
  hasVoiceover: boolean;
  hasReactionOverlay: boolean;
  hasTextOverlay: boolean;
  captions: string[];
  compliancePassed: boolean;
  createdAt: string;
}

export interface Submission {
  id: string;
  campaignId: string;
  distributorId: string;
  clipAssetId: string;
  platform: Platform;
  postUrl: string;
  status: SubmissionStatus;
  submittedAt: string;
}

export interface SubmissionMetricSnapshot {
  id: string;
  submissionId: string;
  capturedAt: string;
  views: number;
  likes: number | null;
  comments: number | null;
}

export interface CampaignAttributionRecord {
  campaignId: string;
  distributorId: string;
  submissionId: string;
  latestViews: number;
  latestLikes: number | null;
  latestComments: number | null;
  payoutEligible: boolean;
  updatedAt: string;
}

export interface CampaignRecommendation {
  score: number;
  confidence: number;
  reasons: string[];
}

export interface CampaignFeedRecommendationPayload {
  modelVersion: string;
  enabled: boolean;
  scores: Record<string, number>;
  reasons: Record<string, string[]>;
  confidence: Record<string, number>;
  profile: {
    totalSubmissions: number;
    avgViews: number;
    payoutRate: number;
  } | null;
}
