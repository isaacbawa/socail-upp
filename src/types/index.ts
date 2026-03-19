export type UserRole = 'OWNER' | 'DISTRIBUTOR';

export interface Campaign {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatar?: string;
  title: string;
  description: string;
  videoUrl: string;
  rules: {
    allowedEdits: string[];
    allowedPlatforms: string[];
    durationDays: number;
  };
  limits: {
    maxDistributors: number;
    currentDistributors: number;
  };
  status: 'DRAFT' | 'PAID' | 'ACTIVE' | 'COMPLETED';
  budget: number;
  createdAt: string;
}

export interface Submission {
  id: string;
  campaignId: string;
  distributorId: string;
  postUrl: string;
  platform: 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE';
  metrics: {
    views: number;
    likes: number;
    comments: number;
  };
  status: 'PENDING' | 'VALIDATED' | 'REJECTED';
  submittedAt: string;
}

export interface Participation {
  campaignId: string;
  distributorId: string;
  joinedAt: string;
  status: 'ACTIVE' | 'SUBMITTED' | 'COMPLETED';
}