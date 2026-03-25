"use client";

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Campaign, Platform } from '@/types';
import {
  ArrowRight,
  Clock,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';

export type FeedSortMode = 'PERSONALIZED' | 'BEST_OPPORTUNITY' | 'HIGH_REWARD' | 'ENDING_SOON' | 'LOW_COMPETITION';
export type FeedPlatformFilter = 'ALL' | Platform;

type SortMode = FeedSortMode;

interface CampaignFeedExperienceProps {
  mode: 'public' | 'dashboard';
  title: string;
  subtitle: string;
  compactTop?: boolean;
  query?: string;
  onQueryChange?: (value: string) => void;
  platformFilter?: FeedPlatformFilter;
  onPlatformFilterChange?: (value: FeedPlatformFilter) => void;
  sortMode?: FeedSortMode;
  onSortModeChange?: (value: FeedSortMode) => void;
}

const PAGE_SIZE = 18;
export const FEED_PLATFORM_OPTIONS: Array<FeedPlatformFilter> = ['ALL', 'TIKTOK', 'INSTAGRAM', 'YOUTUBE_SHORTS', 'FACEBOOK'];
export const FEED_SORT_OPTIONS: Array<{ value: FeedSortMode; label: string }> = [
  { value: 'PERSONALIZED', label: 'Personalized' },
  { value: 'BEST_OPPORTUNITY', label: 'Best opportunity' },
  { value: 'HIGH_REWARD', label: 'High reward' },
  { value: 'ENDING_SOON', label: 'Ending soon' },
  { value: 'LOW_COMPETITION', label: 'Low competition' },
];

type CampaignFeedApiResponse = {
  data: Campaign[];
  page?: {
    hasMore?: boolean;
    nextCursor?: string | null;
  };
  recommendation?: {
    modelVersion?: string;
    enabled?: boolean;
    scores?: Record<string, number>;
    reasons?: Record<string, string[]>;
    confidence?: Record<string, number>;
    profile?: {
      totalSubmissions: number;
      avgViews: number;
      payoutRate: number;
    } | null;
  };
  personalization?: {
    modelVersion?: string;
    enabled?: boolean;
    scores?: Record<string, number>;
    reasons?: Record<string, string[]>;
    confidence?: Record<string, number>;
    profile?: {
      totalSubmissions: number;
      avgViews: number;
      payoutRate: number;
    } | null;
  };
};

const recommendationReasonLabel: Record<string, string> = {
  PLATFORM_AFFINITY: 'Platform fit',
  STYLE_FIT: 'Style fit',
  HIGH_PAYOUT: 'High payout',
  LOW_COMPETITION: 'Low competition',
  TRENDING: 'Trending',
  FRESH: 'Fresh',
  ENDING_SOON: 'Ending soon',
  EXPLORATION: 'New opportunity',
};

function formatCurrency(currency: Campaign['currency'], amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function calcDaysLeft(campaign: Campaign) {
  const endsAt = campaign.endsAt ? new Date(campaign.endsAt) : null;
  return endsAt
    ? Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : campaign.durationDays;
}

function scoreOpportunity(campaign: Campaign) {
  const daysLeft = calcDaysLeft(campaign);
  const capacityLeft = Math.max(0, campaign.maxDistributors - campaign.joinedDistributors);
  const capacityScore = (capacityLeft / Math.max(1, campaign.maxDistributors)) * 100;
  const rewardPerSpot = campaign.feeAmount / Math.max(1, campaign.maxDistributors);
  const urgencyScore = Math.max(0, 30 - daysLeft);

  return rewardPerSpot + capacityScore + urgencyScore;
}

function getSortedCampaigns(
  campaigns: Campaign[],
  sortMode: SortMode,
  personalizationScores: Record<string, number>
) {
  const sorted = [...campaigns];

  sorted.sort((a, b) => {
    if (sortMode === 'PERSONALIZED') {
      const scoreA = personalizationScores[a.id] ?? scoreOpportunity(a);
      const scoreB = personalizationScores[b.id] ?? scoreOpportunity(b);
      return scoreB - scoreA;
    }

    if (sortMode === 'HIGH_REWARD') return b.feeAmount - a.feeAmount;
    if (sortMode === 'LOW_COMPETITION') {
      return (a.joinedDistributors / Math.max(1, a.maxDistributors)) - (b.joinedDistributors / Math.max(1, b.maxDistributors));
    }
    if (sortMode === 'ENDING_SOON') return calcDaysLeft(a) - calcDaysLeft(b);

    return scoreOpportunity(b) - scoreOpportunity(a);
  });

  return sorted;
}

function CampaignCardSkeleton() {
  return (
    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/40">
      <CardHeader className="space-y-3 pb-2">
        <div className="h-3 w-36 animate-pulse rounded bg-white/10" />
        <div className="h-6 w-3/4 animate-pulse rounded bg-white/10" />
        <div className="h-4 w-full animate-pulse rounded bg-white/10" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-white/10" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="h-2 w-full animate-pulse rounded bg-white/10" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-white/10" />
        <div className="flex gap-2">
          <div className="h-5 w-16 animate-pulse rounded bg-white/10" />
          <div className="h-5 w-16 animate-pulse rounded bg-white/10" />
          <div className="h-5 w-16 animate-pulse rounded bg-white/10" />
        </div>
      </CardContent>
      <CardFooter className="flex gap-2 pt-0">
        <div className="h-10 w-full animate-pulse rounded bg-white/10" />
        <div className="h-10 w-full animate-pulse rounded bg-white/10" />
      </CardFooter>
    </Card>
  );
}

export function CampaignFeedExperience({
  mode,
  title,
  subtitle,
  compactTop = false,
  query: controlledQuery,
  onQueryChange,
  platformFilter: controlledPlatformFilter,
  onPlatformFilterChange,
  sortMode: controlledSortMode,
  onSortModeChange,
}: CampaignFeedExperienceProps) {
  // Get authenticated user info from Clerk
  const { userId, isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  const [campaigns, setCampaigns] = React.useState<Campaign[]>([]);
  const [internalQuery, setInternalQuery] = React.useState('');
  const [internalPlatformFilter, setInternalPlatformFilter] = React.useState<FeedPlatformFilter>('ALL');
  const [internalSortMode, setInternalSortMode] = React.useState<SortMode>('PERSONALIZED');
  const [isLoading, setIsLoading] = React.useState(true);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [joiningCampaignId, setJoiningCampaignId] = React.useState<string | null>(null);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMore, setHasMore] = React.useState(true);
  const [personalizationScores, setPersonalizationScores] = React.useState<Record<string, number>>({});
  const [recommendationReasons, setRecommendationReasons] = React.useState<Record<string, string[]>>({});
  const [recommendationConfidence, setRecommendationConfidence] = React.useState<Record<string, number>>({});
  const [recommendationModelVersion, setRecommendationModelVersion] = React.useState<string | null>(null);
  const [isPersonalizationEnabled, setIsPersonalizationEnabled] = React.useState(false);
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const nextCursorRef = React.useRef<string | null>(null);
  const hasMoreRef = React.useRef(true);
  const requestInFlightRef = React.useRef(false);

  const query = controlledQuery ?? internalQuery;
  const platformFilter = controlledPlatformFilter ?? internalPlatformFilter;
  const sortMode = controlledSortMode ?? internalSortMode;

  const setQuery = React.useCallback((value: string) => {
    onQueryChange?.(value);
    if (controlledQuery === undefined) {
      setInternalQuery(value);
    }
  }, [controlledQuery, onQueryChange]);

  const setPlatformFilter = React.useCallback((value: FeedPlatformFilter) => {
    onPlatformFilterChange?.(value);
    if (controlledPlatformFilter === undefined) {
      setInternalPlatformFilter(value);
    }
  }, [controlledPlatformFilter, onPlatformFilterChange]);

  const setSortMode = React.useCallback((value: FeedSortMode) => {
    onSortModeChange?.(value);
    if (controlledSortMode === undefined) {
      setInternalSortMode(value);
    }
  }, [controlledSortMode, onSortModeChange]);

  const loadCampaignsPage = React.useCallback(async (reset: boolean) => {
    if (requestInFlightRef.current) return;

    if (reset) {
      setIsLoading(true);
      setHasMore(true);
      hasMoreRef.current = true;
      setNextCursor(null);
      nextCursorRef.current = null;
      setError(null);
    } else {
      if (!hasMoreRef.current) return;
      setIsLoadingMore(true);
    }

    requestInFlightRef.current = true;

    try {
      const params = new URLSearchParams({
        status: 'ACTIVE',
        limit: String(PAGE_SIZE),
        personalize: '1',
      });

      const activeCursor = reset ? null : nextCursorRef.current;
      if (activeCursor) {
        params.set('cursor', activeCursor);
      }

      const response = await fetch(`/api/campaigns?${params.toString()}`, { cache: 'no-store' });
      if (!response.ok) {
        let errorMessage = 'Unable to load campaigns right now.';
        try {
          const raw = await response.text();
          const payload = raw.trim() ? JSON.parse(raw) as { error?: string } : {};
          if (payload?.error) {
            errorMessage = payload.error;
          }
        } catch {
          // Ignore parse errors and fall back to default copy.
        }

        setError(errorMessage);
        setHasMore(false);
        hasMoreRef.current = false;
        setNextCursor(null);
        nextCursorRef.current = null;
        return;
      }

      const raw = await response.text();
      const data = raw.trim() ? JSON.parse(raw) as CampaignFeedApiResponse : { data: [] };
      const incoming = data.data ?? [];
      const recommendation = data.recommendation ?? data.personalization;

      setCampaigns((prev) => {
        const merged = reset ? incoming : [...prev, ...incoming];
        return Array.from(new Map(merged.map((campaign) => [campaign.id, campaign])).values());
      });

      setPersonalizationScores((prev) => ({
        ...(reset ? {} : prev),
        ...(recommendation?.scores ?? {}),
      }));

      setRecommendationReasons((prev) => ({
        ...(reset ? {} : prev),
        ...(recommendation?.reasons ?? {}),
      }));

      setRecommendationConfidence((prev) => ({
        ...(reset ? {} : prev),
        ...(recommendation?.confidence ?? {}),
      }));

      setIsPersonalizationEnabled(Boolean(recommendation?.enabled));
      setRecommendationModelVersion(recommendation?.modelVersion ?? null);

      const hasMoreValue = Boolean(data.page?.hasMore);
      const nextCursorValue = data.page?.nextCursor ?? null;

      setNextCursor(nextCursorValue);
      nextCursorRef.current = nextCursorValue;
      setHasMore(hasMoreValue);
      hasMoreRef.current = hasMoreValue;
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unexpected error while loading campaigns.');
      setHasMore(false);
      hasMoreRef.current = false;
      setNextCursor(null);
      nextCursorRef.current = null;
    } finally {
      requestInFlightRef.current = false;
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  React.useEffect(() => {
    void loadCampaignsPage(true);
  }, [loadCampaignsPage]);

  React.useEffect(() => {
    if (!sentinelRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (!first?.isIntersecting) return;
        if (isLoading || isLoadingMore || !hasMore) return;
        void loadCampaignsPage(false);
      },
      { rootMargin: '220px 0px' }
    );

    observer.observe(sentinelRef.current);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoading, isLoadingMore, loadCampaignsPage]);

  const filteredCampaigns = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const visible = campaigns.filter((campaign) => {
      const queryMatch =
        !normalizedQuery ||
        campaign.title.toLowerCase().includes(normalizedQuery) ||
        campaign.description.toLowerCase().includes(normalizedQuery) ||
        campaign.ownerId.toLowerCase().includes(normalizedQuery);

      const platformMatch =
        platformFilter === 'ALL' || campaign.rules.allowedPlatforms.includes(platformFilter);

      return queryMatch && platformMatch;
    });

    return getSortedCampaigns(visible, sortMode, personalizationScores);
  }, [campaigns, query, platformFilter, sortMode, personalizationScores]);

  const hasActiveFilters = Boolean(query.trim()) || platformFilter !== 'ALL' || sortMode !== 'PERSONALIZED';

  const stats = React.useMemo(() => {
    const totalPayout = filteredCampaigns.reduce((sum, campaign) => sum + campaign.feeAmount, 0);
    const totalSpots = filteredCampaigns.reduce((sum, campaign) => sum + campaign.maxDistributors, 0);
    const openSpots = filteredCampaigns.reduce((sum, campaign) => sum + Math.max(0, campaign.maxDistributors - campaign.joinedDistributors), 0);

    return {
      totalCampaigns: filteredCampaigns.length,
      totalPayout,
      totalSpots,
      openSpots,
    };
  }, [filteredCampaigns]);

  const joinCampaign = React.useCallback(
    async (campaignId: string) => {
      // Check if user is authenticated
      if (!isLoaded) {
        return; // Still loading auth state
      }

      if (!isSignedIn || !userId) {
        // Store the campaign ID for auto-join after sign-in
        sessionStorage.setItem('pendingJoinCampaignId', campaignId);
        // Redirect to studio (protected route that triggers sign-in)
        router.push('/studio');
        return;
      }

      // User is authenticated - proceed with join
      setJoiningCampaignId(campaignId);
      setError(null);
      setMessage(null);

      try {
        const response = await fetch(`/api/campaigns/${campaignId}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });

        // Safely parse JSON response - handle HTML error pages
        let data: { error?: string; data?: unknown } = {};
        try {
          const raw = await response.text();
          if (raw.trim()) {
            data = JSON.parse(raw) as { error?: string; data?: unknown };
          }
        } catch {
          // Response is not valid JSON (likely HTML error page)
          if (!response.ok) {
            setError(`Campaign join failed (HTTP ${response.status}). Please try again.`);
            return;
          }
        }

        if (!response.ok) {
          if (response.status === 401) {
            setError('You must be signed in to join this campaign.');
            return;
          }

          setError(data.error ?? 'Unable to join campaign.');
          return;
        }

        setMessage('Joined successfully. Redirecting to campaign workspace...');
        await loadCampaignsPage(true);
        router.push(`/editor/${campaignId}?joined=1`);
      } catch (joinError) {
        setError(joinError instanceof Error ? joinError.message : 'Unexpected error joining campaign.');
      } finally {
        setJoiningCampaignId(null);
      }
    },
    [isLoaded, isSignedIn, userId, router, loadCampaignsPage]
  );

  // Auto-join after sign-in: check if there's a pending campaign join on load
  React.useEffect(() => {
    if (isLoaded && isSignedIn && userId) {
      const pendingCampaignId = sessionStorage.getItem('pendingJoinCampaignId');
      if (pendingCampaignId) {
        sessionStorage.removeItem('pendingJoinCampaignId');
        void joinCampaign(pendingCampaignId);
      }
    }
  }, [isLoaded, isSignedIn, userId, joinCampaign]);

  return (
    <div className="space-y-8">
      {!compactTop ? (
        <section className="overflow-hidden rounded-2xl border border-[#19B0DD]/20 bg-gradient-to-r from-[#0F1D4A]/80 via-[#0D2A55]/70 to-[#0E3342]/80 p-6 shadow-[0_0_80px_-30px_rgba(25,176,221,0.45)] sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_1fr]">
            <div className="space-y-4">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
              <p className="max-w-2xl text-sm text-[#D7E9F0]/80 sm:text-base">{subtitle}</p>

              {isPersonalizationEnabled ? (
                <p className="text-xs text-[#8ecad9]">
                  Recommendation ranking is active using campaign momentum, payout efficiency, platform affinity, and creative fit.
                </p>
              ) : (
                <p className="text-xs text-[#8ecad9]">
                  Sign in and submit campaign clips to unlock high-confidence personalized recommendations.
                </p>
              )}

              {recommendationModelVersion ? (
                <p className="text-[11px] text-[#75adc0]">Model: {recommendationModelVersion}</p>
              ) : null}

            </div>

            <div className="grid grid-cols-2 gap-3">
              <Card className="border-[#19B0DD]/20 bg-[#0A162E]/70">
                <CardContent className="p-4">
                  <p className="text-xs text-[#98B8C6]">Loaded campaigns</p>
                  <p className="mt-2 text-2xl font-bold text-white">{campaigns.length}</p>
                </CardContent>
              </Card>
              <Card className="border-[#19B0DD]/20 bg-[#0A162E]/70">
                <CardContent className="p-4">
                  <p className="text-xs text-[#98B8C6]">Open spots</p>
                  <p className="mt-2 text-2xl font-bold text-white">{stats.openSpots}</p>
                </CardContent>
              </Card>
              <Card className="col-span-2 border-[#19B0DD]/20 bg-[#0A162E]/70">
                <CardContent className="p-4">
                  <p className="text-xs text-[#98B8C6]">Total live payout pool</p>
                  <p className="mt-2 text-2xl font-bold text-white">{formatCurrency('USD', stats.totalPayout)}</p>
                  <p className="mt-1 text-xs text-[#89A8B6]">Across {stats.totalSpots} total distributor slots</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      ) : null}

      {!compactTop ? (
        <section className="space-y-4 rounded-2xl border border-[#19B0DD]/10 bg-[#0F1D4A]/35 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {FEED_PLATFORM_OPTIONS.map((platform) => (
                <Button
                  key={platform}
                  type="button"
                  variant="outline"
                  onClick={() => setPlatformFilter(platform)}
                  className={cn(
                    'h-8 border-[#19B0DD]/25 text-xs text-[#BBD4DE] hover:bg-[#19B0DD]/10 hover:text-white',
                    platformFilter === platform && 'border-[#19B0DD]/60 bg-[#19B0DD]/20 text-white'
                  )}
                >
                  {platform === 'ALL' ? 'All platforms' : platform}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#BBD4DE]">
              {FEED_SORT_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  variant="outline"
                  onClick={() => setSortMode(option.value)}
                  className={cn(
                    'h-8 border-[#19B0DD]/25 text-xs text-[#BBD4DE] hover:bg-[#19B0DD]/10 hover:text-white',
                    sortMode === option.value && 'border-[#19B0DD]/60 bg-[#19B0DD]/20 text-white'
                  )}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {message ? (
        <p className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
          {message}
        </p>
      ) : null}

      {error ? (
        <p className="rounded-md border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
          {error}
          {mode === 'public' ? (
            <span className="ml-2">
              <Link href="/studio" className="font-semibold underline underline-offset-4">
                Open Studio
              </Link>
            </span>
          ) : null}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <CampaignCardSkeleton key={index} />
          ))}
        </div>
      ) : null}

      {!isLoading && filteredCampaigns.length === 0 ? (
        <Card className="border-[#19B0DD]/20 bg-[#0F1D4A]/50">
          <CardContent className="py-12 text-center">
            <p className="text-lg font-semibold text-white">
              {hasActiveFilters ? 'No campaigns match your current filters.' : 'No campaigns available yet.'}
            </p>
            <p className="mt-2 text-sm text-gray-400">
              {hasActiveFilters
                ? 'Try broadening your search or switching to another sort mode.'
                : 'Campaigns will appear here as soon as owners publish active campaigns.'}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4 border-[#19B0DD]/30 text-[#19B0DD] hover:bg-[#19B0DD]/5"
              onClick={() => {
                setQuery('');
                setPlatformFilter('ALL');
                setSortMode('PERSONALIZED');
              }}
            >
              Reset feed filters
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {!isLoading && filteredCampaigns.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredCampaigns.map((campaign) => {
            const daysLeft = calcDaysLeft(campaign);
            const participationRate = Math.min(
              100,
              Math.round((campaign.joinedDistributors / Math.max(1, campaign.maxDistributors)) * 100)
            );
            const remainingSpots = Math.max(0, campaign.maxDistributors - campaign.joinedDistributors);
            const rewardPerSpot = Math.round(campaign.feeAmount / Math.max(1, campaign.maxDistributors));

            return (
              <Card
                key={campaign.id}
                className="group overflow-hidden border-[#19B0DD]/10 bg-[#0F1D4A]/50 transition-all duration-200 hover:-translate-y-1 hover:border-[#19B0DD]/35 hover:shadow-[0_12px_40px_-20px_rgba(25,176,221,0.6)]"
              >
                <CardHeader className="space-y-3 pb-2">
                  <div className="flex items-start justify-between gap-2 text-xs text-gray-400">
                    <span className="uppercase tracking-[0.15em]">Owner: {campaign.ownerId}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#19B0DD]/30 px-2 py-0.5 text-[#a5deee]">
                      <Clock className="h-3 w-3" /> {daysLeft}d left
                    </span>
                  </div>

                  <CardTitle className="line-clamp-2 text-xl text-white transition-colors group-hover:text-[#87dff7]">
                    {campaign.title}
                  </CardTitle>
                  <p className="line-clamp-3 text-sm text-gray-400">{campaign.description}</p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-[#19B0DD]/20 bg-[#0B1935]/70 p-2.5">
                      <p className="text-[10px] uppercase tracking-wide text-[#9ec9d6]">Payout</p>
                      <p className="mt-1 text-sm font-semibold text-white">{formatCurrency(campaign.currency, campaign.feeAmount)}</p>
                    </div>
                    <div className="rounded-lg border border-[#19B0DD]/20 bg-[#0B1935]/70 p-2.5">
                      <p className="text-[10px] uppercase tracking-wide text-[#9ec9d6]">Per spot</p>
                      <p className="mt-1 text-sm font-semibold text-white">{formatCurrency(campaign.currency, rewardPerSpot)}</p>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-gray-400">Fill progress</span>
                      <span className="text-gray-200">{campaign.joinedDistributors}/{campaign.maxDistributors}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#11141A]">
                      <div className="h-full bg-[#19B0DD] transition-all duration-500" style={{ width: `${participationRate}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-300">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#19B0DD]" />
                      {remainingSpots} spots left
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#93dff5]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {Math.round(personalizationScores[campaign.id] ?? scoreOpportunity(campaign))} score
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {campaign.rules.allowedPlatforms.map((platform) => (
                      <Badge key={platform} variant="outline" className="border-[#19B0DD]/25 text-[10px] text-gray-300">
                        {platform}
                      </Badge>
                    ))}
                    <Badge className="bg-[#19B0DD]/15 text-[#9eeaff] hover:bg-[#19B0DD]/15">
                      <Trophy className="mr-1 h-3 w-3" />
                      {campaign.status}
                    </Badge>
                    {(recommendationReasons[campaign.id] ?? []).slice(0, 2).map((reason) => (
                      <Badge key={`${campaign.id}-${reason}`} className="bg-[#173450] text-[#9ad5ea] hover:bg-[#173450]">
                        {recommendationReasonLabel[reason] ?? reason}
                      </Badge>
                    ))}
                    {recommendationConfidence[campaign.id] !== undefined ? (
                      <Badge variant="outline" className="border-[#2f4e65] text-[#98c5d6]">
                        {Math.round(recommendationConfidence[campaign.id] * 100)}% confidence
                      </Badge>
                    ) : null}
                  </div>
                </CardContent>

                <CardFooter className="flex gap-2 pt-0">
                  <Button
                    className="w-full bg-white font-semibold text-[#0F1D4A] hover:bg-gray-200"
                    onClick={() => joinCampaign(campaign.id)}
                    disabled={joiningCampaignId === campaign.id || remainingSpots === 0}
                  >
                    {remainingSpots === 0
                      ? 'Full'
                      : joiningCampaignId === campaign.id
                        ? 'Joining...'
                        : 'Join'}
                  </Button>
                  <Link href={`/editor/${campaign.id}`} className="w-full">
                    <Button variant="outline" className="w-full border-[#19B0DD]/30 text-[#19B0DD] hover:bg-[#19B0DD]/5">
                      Open <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : null}

      {!isLoading && hasMore ? (
        <div ref={sentinelRef} className="flex flex-col items-center gap-3 py-3">
          {isLoadingMore ? (
            <p className="text-sm text-[#9ec9d6]">Loading more campaigns...</p>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadCampaignsPage(false)}
              className="border-[#19B0DD]/30 text-[#9edbf0] hover:bg-[#19B0DD]/10 hover:text-white"
            >
              Load more campaigns
            </Button>
          )}
        </div>
      ) : null}

      {!isLoading && !hasMore && campaigns.length > 0 ? (
        <p className="py-2 text-center text-xs text-[#8aaab8]">You have reached the end of the feed.</p>
      ) : null}
    </div>
  );
}
