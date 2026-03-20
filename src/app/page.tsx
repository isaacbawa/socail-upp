"use client";

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  CampaignFeedExperience,
  FEED_PLATFORM_OPTIONS,
  FEED_SORT_OPTIONS,
  type FeedPlatformFilter,
  type FeedSortMode,
} from '@/components/feed/CampaignFeedExperience';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Search } from 'lucide-react';

const platformLabel: Record<FeedPlatformFilter, string> = {
  ALL: 'All platforms',
  TIKTOK: 'TikTok',
  INSTAGRAM: 'Instagram',
  YOUTUBE_SHORTS: 'YouTube Shorts',
  FACEBOOK: 'Facebook',
};

const sortLabel: Record<FeedSortMode, string> = Object.fromEntries(
  FEED_SORT_OPTIONS.map((item) => [item.value, item.label])
) as Record<FeedSortMode, string>;

export default function Home() {
  const [query, setQuery] = React.useState('');
  const [platformFilter, setPlatformFilter] = React.useState<FeedPlatformFilter>('ALL');
  const [sortMode, setSortMode] = React.useState<FeedSortMode>('PERSONALIZED');

  return (
    <div className="min-h-screen bg-[#0C1018] text-white">
      <header className="sticky top-0 z-40 border-b border-[#1f2f49] bg-[#0C1018]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-3 sm:px-5">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#19B0DD] text-sm font-bold text-white">CS</div>
            <span className="text-base font-semibold tracking-tight">Campaign Feed</span>
          </Link>

          <div className="ml-2 flex min-w-0 items-center gap-2 overflow-x-auto">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                className="h-9 w-[150px] rounded-full border border-[#264166] bg-[#0E1626] pl-8 pr-3 text-sm text-gray-100 outline-none placeholder:text-gray-500 focus:border-[#19B0DD]/60 sm:w-[220px]"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-9 rounded-full border-[#264166] bg-[#0E1626] text-gray-200 hover:bg-[#15243c]">
                  {platformLabel[platformFilter]} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="border-[#264166] bg-[#0E1626] text-gray-100">
                {FEED_PLATFORM_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option}
                    onClick={() => setPlatformFilter(option)}
                    className="focus:bg-[#1b2d4a] focus:text-white"
                  >
                    {platformLabel[option]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-9 rounded-full border-[#264166] bg-[#0E1626] text-gray-200 hover:bg-[#15243c]">
                  Sort: {sortLabel[sortMode]} <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="border-[#264166] bg-[#0E1626] text-gray-100">
                {FEED_SORT_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => setSortMode(option.value)}
                    className="focus:bg-[#1b2d4a] focus:text-white"
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <Link href="/pricing" className="text-sm text-gray-300 hover:text-white">Pricing</Link>
            <Link href="/about" className="text-sm text-gray-300 hover:text-white">About</Link>
            <Link href="/studio">
              <Button className="bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90">Studio</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] px-3 py-5 sm:px-5">
        <CampaignFeedExperience
          mode="public"
          title="Campaign Feed"
          subtitle=""
          compactTop
          query={query}
          onQueryChange={setQuery}
          platformFilter={platformFilter}
          onPlatformFilterChange={setPlatformFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
        />
      </main>
    </div>
  );
}
