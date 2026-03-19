"use client";

import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Users, 
  Eye, 
  DollarSign, 
  TrendingUp, 
  Video,
  Play,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Platform Overview</h1>
          <p className="text-gray-400">Real-time performance metrics for your content ecosystem.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-[#0F1D4A] border-[#19B0DD]/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Views</CardTitle>
              <Eye className="h-4 w-4 text-[#19B0DD]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">4.2M</div>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +12.5% from last month
              </p>
            </CardContent>
          </Card>
          <Card className="bg-[#0F1D4A] border-[#19B0DD]/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Distributors</CardTitle>
              <Users className="h-4 w-4 text-[#19B0DD]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">342</div>
              <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +8 new today
              </p>
            </CardContent>
          </Card>
          <Card className="bg-[#0F1D4A] border-[#19B0DD]/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Active Campaigns</CardTitle>
              <Video className="h-4 w-4 text-[#19B0DD]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">14</div>
              <p className="text-xs text-gray-400 mt-1">3 ending this week</p>
            </CardContent>
          </Card>
          <Card className="bg-[#0F1D4A] border-[#19B0DD]/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Payouts</CardTitle>
              <DollarSign className="h-4 w-4 text-[#19B0DD]" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">$12,450</div>
              <p className="text-xs text-gray-400 mt-1">Next payout: Oct 15</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart Placeholder */}
          <Card className="lg:col-span-2 bg-[#0F1D4A]/50 border-[#19B0DD]/10">
            <CardHeader>
              <CardTitle className="text-white">Performance Velocity</CardTitle>
              <CardDescription className="text-gray-400">Aggregate views across all distribution channels.</CardDescription>
            </CardHeader>
            <CardContent className="h-64 flex items-end justify-between px-8 pb-4">
              {[40, 60, 45, 90, 65, 80, 70, 85, 95, 100].map((h, i) => (
                <div key={i} className="w-8 bg-[#19B0DD]/20 rounded-t-md relative group">
                  <div 
                    className="absolute bottom-0 w-full bg-[#19B0DD] rounded-t-md transition-all duration-500" 
                    style={{ height: `${h}%` }}
                  />
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-[#19B0DD] text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap z-10 transition-opacity">
                    {h * 10}k views
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Active Campaigns List */}
          <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10">
            <CardHeader>
              <CardTitle className="text-white">Active Campaigns</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { name: 'Ultra-Tech X Launch', progress: 75, views: '1.2M' },
                { name: 'Lifestyle Vlog Summer', progress: 30, views: '450k' },
                { name: 'Gaming Highlights #4', progress: 95, views: '2.1M' },
              ].map((c, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-200">{c.name}</span>
                    <span className="text-[#19B0DD]">{c.views}</span>
                  </div>
                  <Progress value={c.progress} className="h-1.5" />
                </div>
              ))}
              <Button variant="outline" className="w-full mt-4 border-[#19B0DD]/30 text-[#19B0DD] hover:bg-[#19B0DD]/5">
                View All Campaigns
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Submissions */}
        <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-white">Recent Post Submissions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-[#19B0DD]/10 bg-[#11141A]/50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Distributor</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Campaign</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Platform</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Metrics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#19B0DD]/5">
                  {[
                    { distributor: 'Cody Fisher', campaign: 'Tech Review', platform: 'TikTok', status: 'Validated', views: '24.5k' },
                    { distributor: 'Jane Cooper', campaign: 'Gaming Clip', platform: 'YouTube', status: 'Pending', views: '1.2k' },
                    { distributor: 'Guy Hawkins', campaign: 'Summer Vlog', platform: 'Instagram', status: 'Validated', views: '8.9k' },
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-[#19B0DD]/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback>{row.distributor[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium text-gray-200">{row.distributor}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-300">{row.campaign}</td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="text-xs">{row.platform}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {row.status === 'Validated' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Clock className="w-4 h-4 text-amber-500" />}
                          <span className={cn("text-sm", row.status === 'Validated' ? "text-emerald-500" : "text-amber-500")}>{row.status}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-[#19B0DD]">{row.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}