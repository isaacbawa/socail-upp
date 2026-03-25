"use client";

import React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, Eye, Send, Video } from 'lucide-react';

type Stats = {
    activeCampaigns: number;
    totalSubmissions: number;
    totalViews: number;
};

export default function CreatorStudioPage() {
    const searchParams = useSearchParams();
    const status = searchParams.get('status');
    const campaign = searchParams.get('campaign');
    const [stats, setStats] = React.useState<Stats>({
        activeCampaigns: 0,
        totalSubmissions: 0,
        totalViews: 0,
    });

    React.useEffect(() => {
        const load = async () => {
            const response = await fetch('/api/stats', { cache: 'no-store' });
            if (!response.ok) return;
            const raw = await response.text();
            const data = raw.trim() ? JSON.parse(raw) as { data: Stats } : { data: { submissionsCount: 0, totalViews: 0, avgViews: 0 } };
            setStats(data.data);
        };

        void load();
    }, []);

    return (
        <DashboardLayout roleOverride="OWNER">
            <div className="space-y-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Creator / Brand Studio</h1>
                        <p className="text-sm text-gray-400">Launch campaigns, enforce clip rules, and monitor distribution performance.</p>
                    </div>
                    <Link href="/owner/campaigns/new">
                        <Button className="bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90">Create Campaign</Button>
                    </Link>
                </div>

                {status === 'activated' ? (
                    <Card className="border-emerald-500/30 bg-emerald-500/10">
                        <CardContent className="py-3 text-sm text-emerald-200">
                            Campaign activated successfully{campaign ? ` (${campaign}).` : '.'}
                        </CardContent>
                    </Card>
                ) : null}

                {status === 'draft-created' ? (
                    <Card className="border-[#19B0DD]/30 bg-[#19B0DD]/10">
                        <CardContent className="py-3 text-sm text-[#bde6f4]">
                            Campaign draft created successfully{campaign ? ` (${campaign}).` : '.'}
                        </CardContent>
                    </Card>
                ) : null}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Card className="border-[#19B0DD]/15 bg-[#0F1D4A]/50">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm text-gray-300">Active Campaigns</CardTitle>
                            <Video className="h-4 w-4 text-[#19B0DD]" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-white">{stats.activeCampaigns}</p>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/15 bg-[#0F1D4A]/50">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm text-gray-300">Total Submissions</CardTitle>
                            <Send className="h-4 w-4 text-[#19B0DD]" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-white">{stats.totalSubmissions}</p>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/15 bg-[#0F1D4A]/50">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm text-gray-300">Aggregated Views</CardTitle>
                            <Eye className="h-4 w-4 text-[#19B0DD]" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-white">{stats.totalViews.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                </div>

                <Card className="border-[#19B0DD]/15 bg-[#0F1D4A]/50">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-white">
                            <BarChart3 className="h-5 w-5 text-[#19B0DD]" />
                            Studio Focus
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm text-gray-300">
                        <p>1. Design clear campaign rules before activation.</p>
                        <p>2. Monitor validated submissions and attribution snapshots.</p>
                        <p>3. Optimize future campaigns based on performance evidence.</p>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
