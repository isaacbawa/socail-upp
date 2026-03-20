"use client";

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { CampaignFeedExperience } from '@/components/feed/CampaignFeedExperience';

export default function CampaignFeedPage() {
  return (
    <DashboardLayout roleOverride="DISTRIBUTOR">
      <CampaignFeedExperience
        mode="dashboard"
        title="Active Campaign Feed"
        subtitle="Find high-conviction campaigns, prioritize by payout or competition, and move from join to editor in one workflow."
      />
    </DashboardLayout>
  );
}