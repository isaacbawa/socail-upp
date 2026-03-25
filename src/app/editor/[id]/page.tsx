"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@clerk/nextjs';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Scissors,
  Type,
  Maximize2,
  Captions,
  Video,
  CheckCircle,
  AlertCircle,
  Send,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Campaign } from '@/types';

export default function EditorPage({ params }: { params: { id: string } }) {
  // Get authenticated user info
  const { userId, isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loadingCampaign, setLoadingCampaign] = useState(true);

  const [clipUrl, setClipUrl] = useState('https://example.com/generated-clip.mp4');
  const [sourceUrl, setSourceUrl] = useState('');
  const [selectedSourceRef, setSelectedSourceRef] = useState('');
  const [sourceOptions, setSourceOptions] = useState<Array<{ ref: string; url: string; label: string }>>([]);
  const [trimStartSeconds, setTrimStartSeconds] = useState(0);
  const [trimEndSeconds, setTrimEndSeconds] = useState(45);
  const [durationSeconds, setDurationSeconds] = useState(45);
  const [hasVoiceover, setHasVoiceover] = useState(false);
  const [hasReactionOverlay, setHasReactionOverlay] = useState(true);
  const [hasTextOverlay, setHasTextOverlay] = useState(true);
  const [captionsText, setCaptionsText] = useState('');
  const [clipAssetId, setClipAssetId] = useState<string | null>(null);

  const [platform, setPlatform] = useState<'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK'>('TIKTOK');
  const [postUrl, setPostUrl] = useState('');

  const [isCreatingClip, setIsCreatingClip] = useState(false);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    const loadCampaign = async () => {
      setLoadingCampaign(true);
      try {
        const response = await fetch(`/api/campaigns/${params.id}`, { cache: 'no-store' });
        if (!response.ok) {
          setError('Campaign not found.');
          return;
        }
        const raw = await response.text();
        const data = raw.trim() ? JSON.parse(raw) as { data?: Campaign } : { data: null };

        if (!data.data) {
          setError('Campaign not found.');
          return;
        }

        setCampaign(data.data);
        const refs = data.data.contentAssets?.length
          ? data.data.contentAssets.map((asset) => ({
            ref: asset.mediaRef,
            label: asset.fileName,
          }))
          : [{ ref: data.data.contentUrl, label: 'Campaign source' }];
        const uniqueRefs = refs.filter((value, index, array) => value.ref && array.findIndex((item) => item.ref === value.ref) === index);

        const resolved = await Promise.all(uniqueRefs.map(async (asset) => {
          const accessResponse = await fetch(`/api/media/access?ref=${encodeURIComponent(asset.ref)}`, { cache: 'no-store' });
          if (!accessResponse.ok) {
            return { ref: asset.ref, url: asset.ref, label: asset.label };
          }
          const accessRaw = await accessResponse.text();
          const accessBody = accessRaw.trim() ? JSON.parse(accessRaw) as { data?: { url?: string } } : {};
          return {
            ref: asset.ref,
            url: accessBody.data?.url ?? asset.ref,
            label: asset.label,
          };
        }));

        setSourceOptions(resolved);
        setSelectedSourceRef(resolved[0]?.ref ?? '');
        setSourceUrl(resolved[0]?.url ?? '');
      } finally {
        setLoadingCampaign(false);
      }
    };

    void loadCampaign();
  }, [params.id]);

  React.useEffect(() => {
    if (!campaign) return;
    if (!campaign.rules.allowedPlatforms.includes(platform)) {
      setPlatform(campaign.rules.allowedPlatforms[0] ?? 'TIKTOK');
    }
  }, [campaign, platform]);

  const createClip = async () => {
    // Require authentication
    if (!isLoaded || !isSignedIn) {
      setError('Sign in as a distributor to create clips for this campaign.');
      router.push('/studio');
      return;
    }

    if (!campaign) return;
    setIsCreatingClip(true);
    setMessage(null);
    setError(null);

    const safeTrimStart = Math.max(0, trimStartSeconds);
    const safeTrimEnd = Math.max(safeTrimStart + 1, trimEndSeconds);
    const generatedDuration = Math.max(5, safeTrimEnd - safeTrimStart);
    const generatedClipUrl = `${sourceUrl}#t=${safeTrimStart},${safeTrimEnd}`;

    try {
      const response = await fetch(`/api/campaigns/${campaign.id}/clips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceContentUrl: selectedSourceRef || sourceUrl,
          clipUrl: generatedClipUrl || clipUrl,
          durationSeconds: generatedDuration || durationSeconds,
          hasVoiceover,
          hasReactionOverlay,
          hasTextOverlay,
          captions: captionsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        }),
      });

      const raw = await response.text();
      const data = raw.trim() ? JSON.parse(raw) as { data?: { id: string }; error?: string } : {};
      if (!response.ok || !data.data) {
        setError(data.error ?? 'Failed to create clip asset.');
        return;
      }

      setClipUrl(generatedClipUrl || clipUrl);
      setDurationSeconds(generatedDuration || durationSeconds);
      setClipAssetId(data.data.id);
      setMessage('Clip created and compliance checked successfully.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unexpected clip creation error.');
    } finally {
      setIsCreatingClip(false);
    }
  };

  const submitPost = async () => {
    // Require authentication
    if (!isLoaded || !isSignedIn) {
      setError('Sign in as a distributor to submit your post URL.');
      router.push('/studio');
      return;
    }

    if (!campaign || !clipAssetId) return;
    setIsSubmittingPost(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(`/api/campaigns/${campaign.id}/submissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clipAssetId,
          platform,
          postUrl,
        }),
      });

      const raw = await response.text();
      const data = raw.trim() ? JSON.parse(raw) as { error?: string } : {};
      if (!response.ok) {
        setError(data.error ?? 'Submission failed.');
        return;
      }

      setMessage('Post submitted and attributed successfully. Redirecting to Studio...');
      router.push(`/studio/distributor?campaign=${campaign.id}&status=submitted`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unexpected submission error.');
    } finally {
      setIsSubmittingPost(false);
    }
  };

  return (
    <DashboardLayout roleOverride="DISTRIBUTOR">
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-white">Clip Editor</h1>
            <Badge variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]">Campaign: #CS-{params.id}</Badge>
          </div>
        </div>

        {loadingCampaign ? <p className="text-sm text-gray-400">Loading campaign...</p> : null}
        {message ? <p className="text-sm text-emerald-400">{message}</p> : null}
        {error ? <p className="text-sm text-rose-400">{error}</p> : null}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
          <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10 flex flex-col">
            <div className="p-4 border-b border-[#19B0DD]/10 font-bold text-sm uppercase tracking-wider text-gray-400">Tools</div>
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Scissors className="w-4 h-4 text-[#19B0DD]" /> Trim & Split
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Captions className="w-4 h-4 text-[#19B0DD]" />
                  Caption Editing
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Type className="w-4 h-4 text-[#19B0DD]" /> Text Overlays
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Video className="w-4 h-4 text-[#19B0DD]" /> Reaction Camera
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Maximize2 className="w-4 h-4 text-[#19B0DD]" /> Resize (9:16)
                </Button>
              </div>
            </ScrollArea>
          </Card>

          <Card className="lg:col-span-2 bg-[#11141A] border-[#19B0DD]/10 overflow-hidden flex flex-col">
            <CardHeader>
              <CardTitle className="text-white">Clip Composition & Export</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-gray-300">Source content</label>
                <select
                  className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                  value={selectedSourceRef}
                  onChange={(e) => {
                    const nextRef = e.target.value;
                    setSelectedSourceRef(nextRef);
                    const nextSource = sourceOptions.find((asset) => asset.ref === nextRef);
                    setSourceUrl(nextSource?.url ?? nextRef);
                  }}
                >
                  {(sourceOptions.length ? sourceOptions : [{ ref: campaign?.contentUrl ?? '', url: campaign?.contentUrl ?? '', label: 'Campaign source' }])
                    .filter((asset) => Boolean(asset.url))
                    .map((asset) => (
                      <option key={asset.ref} value={asset.ref}>{asset.label}</option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-300">Trim start (s)</label>
                  <input
                    type="number"
                    min={0}
                    className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                    value={trimStartSeconds}
                    onChange={(e) => setTrimStartSeconds(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-300">Trim end (s)</label>
                  <input
                    type="number"
                    min={1}
                    className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                    value={trimEndSeconds}
                    onChange={(e) => setTrimEndSeconds(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">Generated clip URL</label>
                <input
                  className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                  value={clipUrl}
                  onChange={(e) => setClipUrl(e.target.value)}
                />
              </div>

              <div className="rounded-md border border-[#19B0DD]/20 bg-[#0E1320] p-3">
                <p className="mb-2 text-xs uppercase tracking-wide text-[#8ec9de]">Source preview</p>
                {sourceUrl ? (
                  <video
                    key={sourceUrl}
                    src={sourceUrl}
                    controls
                    className="max-h-64 w-full rounded-md border border-[#19B0DD]/10 bg-black"
                  />
                ) : (
                  <p className="text-xs text-gray-400">No source selected.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm text-gray-300">Duration (seconds)</label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm text-gray-300">Target Platform</label>
                  <select
                    className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK')}
                  >
                    <option value="TIKTOK" disabled={campaign ? !campaign.rules.allowedPlatforms.includes('TIKTOK') : false}>TikTok</option>
                    <option value="INSTAGRAM" disabled={campaign ? !campaign.rules.allowedPlatforms.includes('INSTAGRAM') : false}>Instagram</option>
                    <option value="YOUTUBE_SHORTS" disabled={campaign ? !campaign.rules.allowedPlatforms.includes('YOUTUBE_SHORTS') : false}>YouTube Shorts</option>
                    <option value="FACEBOOK" disabled={campaign ? !campaign.rules.allowedPlatforms.includes('FACEBOOK') : false}>Facebook</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="inline-flex items-center gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-2 text-sm">
                  <input type="checkbox" checked={hasVoiceover} onChange={(e) => setHasVoiceover(e.target.checked)} />
                  Voiceover
                </label>
                <label className="inline-flex items-center gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-2 text-sm">
                  <input type="checkbox" checked={hasReactionOverlay} onChange={(e) => setHasReactionOverlay(e.target.checked)} />
                  Reaction overlay
                </label>
                <label className="inline-flex items-center gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-2 text-sm col-span-2">
                  <input type="checkbox" checked={hasTextOverlay} onChange={(e) => setHasTextOverlay(e.target.checked)} />
                  Overlay text
                </label>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-gray-300">Captions (one line per caption)</label>
                <textarea
                  className="min-h-32 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 py-2 text-sm"
                  value={captionsText}
                  onChange={(e) => setCaptionsText(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={createClip}
                  disabled={isCreatingClip || !isLoaded || !isSignedIn}
                  className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white"
                >
                  {!isLoaded ? 'Checking account...' : !isSignedIn ? 'Sign in to create clip' : isCreatingClip ? 'Creating clip...' : 'Create Clip Asset'}
                </Button>
                <Badge className="bg-[#0F1D4A] text-gray-200 border border-[#19B0DD]/20">
                  Clip Asset ID: {clipAssetId ?? 'not created'}
                </Badge>
              </div>

              <div className="space-y-2 border-t border-[#19B0DD]/10 pt-4">
                <label className="text-sm text-gray-300">Published post URL</label>
                <input
                  className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm"
                  value={postUrl}
                  onChange={(e) => setPostUrl(e.target.value)}
                  placeholder="https://www.tiktok.com/@creator/video/..."
                />
                <Button
                  onClick={submitPost}
                  disabled={!clipAssetId || isSubmittingPost || !isLoaded || !isSignedIn}
                  className="bg-white text-[#0F1D4A] hover:bg-gray-200"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {!isLoaded ? 'Checking account...' : !isSignedIn ? 'Sign in to submit' : isSubmittingPost ? 'Submitting...' : 'Submit Post URL'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#19B0DD]/10 font-bold text-sm uppercase tracking-wider text-gray-400">Compliance Check</div>
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Campaign Constraints</p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-emerald-500">
                      <CheckCircle className="w-4 h-4" /> 9:16 Vertical Ratio
                    </div>
                    <div className="flex items-center gap-2 text-sm text-emerald-500">
                      <CheckCircle className="w-4 h-4" /> Duration (5 to 180 seconds)
                    </div>
                    <div className="flex items-center gap-2 text-sm text-amber-500">
                      <AlertCircle className="w-4 h-4" /> Voiceover/reaction/text must match campaign rules
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#11141A] border border-[#19B0DD]/10 space-y-2">
                  <p className="text-xs font-bold text-white uppercase tracking-widest">Campaign Rules</p>
                  {campaign ? (
                    <div className="space-y-1 text-xs text-gray-300">
                      <p>Voiceover allowed: {campaign.rules.voiceoverAllowed ? 'Yes' : 'No'}</p>
                      <p>Captions allowed: {campaign.rules.captionsAllowed ? 'Yes' : 'No'}</p>
                      <p>Reaction allowed: {campaign.rules.reactionAllowed ? 'Yes' : 'No'}</p>
                      <p>Overlay text allowed: {campaign.rules.overlayTextAllowed ? 'Yes' : 'No'}</p>
                    </div>
                  ) : null}
                </div>
              </div>
            </ScrollArea>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
