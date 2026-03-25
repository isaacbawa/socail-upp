"use client";

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { CampaignFeedExperience } from '@/components/feed/CampaignFeedExperience';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function DistributorStudioPage() {
    const searchParams = useSearchParams();
    const status = searchParams.get('status');
    const campaign = searchParams.get('campaign');

    return (
        <DashboardLayout roleOverride="DISTRIBUTOR">
            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Distributor Studio</h1>
                        <p className="text-sm text-gray-400">Find campaigns, create compliant clips, submit posts, and track outcomes.</p>
                    </div>
                    <Link href="/distributor/feed">
                        <Button className="bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90">Open Full Feed</Button>
                    </Link>
                </div>

                {status === 'submitted' ? (
                    <Card className="border-emerald-500/30 bg-emerald-500/10">
                        <CardContent className="py-3 text-sm text-emerald-200">
                            Submission recorded successfully{campaign ? ` for campaign ${campaign}.` : '.'}
                        </CardContent>
                    </Card>
                ) : null}

                <Card className="border-[#19B0DD]/15 bg-[#0F1D4A]/50">
                    <CardHeader>
                        <CardTitle className="text-white">Creator Workflow</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm text-gray-300">
                        <p>1. Join campaign from feed.</p>
                        <p>2. Create clip inside editor with campaign rules.</p>
                        <p>3. Submit post URL for tracking and attribution.</p>
                    </CardContent>
                </Card>

                <CampaignFeedExperience
                    mode="dashboard"
                    title="Campaign Discovery"
                    subtitle=""
                    compactTop
                />
            </div>
        </DashboardLayout>
    );
}
