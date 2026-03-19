"use client";

import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Clock, 
  Play, 
  Flame, 
  CheckCircle2,
  Lock
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

const campaigns = [
  {
    id: '1',
    title: 'Ultra-Tech X Launch',
    owner: 'TechGeek Pro',
    image: 'https://picsum.photos/seed/tech1/600/340',
    distributors: 42,
    maxDistributors: 50,
    rules: ['No voiceovers', 'TikTok Only'],
    status: 'ACTIVE',
    daysLeft: 5
  },
  {
    id: '2',
    title: 'Summer Lifestyle Vlog',
    owner: 'Sarah Wanders',
    image: 'https://picsum.photos/seed/travel/600/340',
    distributors: 12,
    maxDistributors: 100,
    rules: ['Captions mandatory', 'Music allowed'],
    status: 'ACTIVE',
    daysLeft: 12
  },
  {
    id: '3',
    title: 'Gaming Epic Fails #10',
    owner: 'ProGamer Hub',
    image: 'https://picsum.photos/seed/game/600/340',
    distributors: 95,
    maxDistributors: 100,
    rules: ['Reaction overlay required'],
    status: 'URGENT',
    daysLeft: 1
  }
];

export default function CampaignFeedPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Active Campaigns</h1>
            <p className="text-gray-400">Discover content to clip and start earning rewards.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]">All Content</Button>
            <Button className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white">My Stats</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="bg-[#0F1D4A]/50 border-[#19B0DD]/10 overflow-hidden group">
              <div className="relative aspect-video">
                <Image 
                  src={campaign.image} 
                  alt={campaign.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F1D4A] to-transparent opacity-60" />
                <div className="absolute top-4 left-4">
                  {campaign.status === 'URGENT' ? (
                    <Badge className="bg-orange-500 text-white border-none flex items-center gap-1">
                      <Flame className="w-3 h-3" /> Ending Soon
                    </Badge>
                  ) : (
                    <Badge className="bg-[#19B0DD] text-white border-none">Active</Badge>
                  )}
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-12 h-12 rounded-full bg-[#19B0DD] flex items-center justify-center text-white shadow-xl shadow-[#19B0DD]/20">
                    <Play className="w-6 h-6 fill-current ml-1" />
                  </div>
                </div>
              </div>
              
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-bold text-[#19B0DD] uppercase tracking-widest">{campaign.owner}</span>
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="w-3 h-3" /> {campaign.daysLeft}d left
                  </div>
                </div>
                <CardTitle className="text-xl text-white group-hover:text-[#19B0DD] transition-colors">
                  {campaign.title}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">Participation</span>
                    <span className="text-white font-medium">{campaign.distributors}/{campaign.maxDistributors} Creators</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#11141A] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#19B0DD] transition-all duration-500" 
                      style={{ width: `${(campaign.distributors / campaign.maxDistributors) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {campaign.rules.map((rule, idx) => (
                    <Badge key={idx} variant="outline" className="text-[10px] border-[#19B0DD]/20 text-gray-300">
                      {rule}
                    </Badge>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="pt-0">
                <Link href={`/editor/${campaign.id}`} className="w-full">
                  <Button className="w-full bg-white hover:bg-gray-200 text-[#0F1D4A] font-bold">
                    Join & Open Editor
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}