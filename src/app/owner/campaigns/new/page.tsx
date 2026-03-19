"use client";

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Upload, 
  Link as LinkIcon, 
  Info, 
  ShieldCheck, 
  CreditCard,
  Rocket
} from 'lucide-react';
import { summarizeLongFormContent } from '@/ai/flows/summarize-long-form-content';

export default function NewCampaignPage() {
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState('');
  const [contentUrl, setContentUrl] = useState('');

  const handleSummarize = async () => {
    if (!contentUrl) return;
    setLoading(true);
    try {
      const result = await summarizeLongFormContent({ content: contentUrl });
      setSummary(result.summary);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Create Distribution Campaign</h1>
          <p className="text-gray-400">Define your rules and empower creators to distribute your message.</p>
        </div>

        <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
          <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <LinkIcon className="w-5 h-5 text-[#19B0DD]" />
                Primary Content
              </CardTitle>
              <CardDescription className="text-gray-400">Link your raw long-form content or upload files.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="video-url">Source Video URL (YouTube, Vimeo, or S3)</Label>
                <div className="flex gap-2">
                  <Input 
                    id="video-url" 
                    placeholder="https://youtube.com/watch?v=..." 
                    className="bg-[#11141A] border-[#19B0DD]/20 text-white"
                    value={contentUrl}
                    onChange={(e) => setContentUrl(e.target.value)}
                  />
                  <Button 
                    type="button" 
                    variant="secondary" 
                    onClick={handleSummarize}
                    disabled={loading || !contentUrl}
                  >
                    {loading ? 'Analyzing...' : 'Auto-Summarize'}
                  </Button>
                </div>
              </div>

              <div className="p-8 border-2 border-dashed border-[#19B0DD]/20 rounded-xl flex flex-col items-center justify-center bg-[#11141A]/30 group hover:border-[#19B0DD]/50 transition-colors cursor-pointer">
                <Upload className="w-10 h-10 text-gray-500 mb-4 group-hover:text-[#19B0DD] transition-colors" />
                <p className="text-sm text-gray-300 font-medium">Click to upload raw mp4/mov</p>
                <p className="text-xs text-gray-500 mt-1">Maximum file size: 2GB</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10">
              <CardHeader>
                <CardTitle className="text-white">Campaign Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Campaign Title</Label>
                  <Input id="title" placeholder="e.g. Summer Tech Showcase" className="bg-[#11141A] border-[#19B0DD]/20" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Brief Description for Distributors</Label>
                  <Textarea 
                    id="description" 
                    placeholder="What is this content about? What's the goal?" 
                    className="bg-[#11141A] border-[#19B0DD]/20 h-32"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#19B0DD]" />
                  Usage Rules
                </CardTitle>
                <CardDescription className="text-gray-400">Strictly define how distributors can edit.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="rule-clip" defaultChecked />
                    <Label htmlFor="rule-clip" className="text-sm font-normal">Clip/Trim Only</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="rule-captions" defaultChecked />
                    <Label htmlFor="rule-captions" className="text-sm font-normal">Custom Captions</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="rule-voiceover" />
                    <Label htmlFor="rule-voiceover" className="text-sm font-normal">Voiceover Allowed</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="rule-reaction" defaultChecked />
                    <Label htmlFor="rule-reaction" className="text-sm font-normal">Reaction Overlay</Label>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#19B0DD]/10">
                  <div className="space-y-2">
                    <Label>Target Platforms</Label>
                    <div className="flex gap-3">
                      <Badge variant="secondary" className="bg-[#19B0DD]/10 text-[#19B0DD] border-[#19B0DD]/20">TikTok</Badge>
                      <Badge variant="secondary" className="bg-[#19B0DD]/10 text-[#19B0DD] border-[#19B0DD]/20">Instagram</Badge>
                      <Badge variant="secondary" className="bg-[#19B0DD]/10 text-[#19B0DD] border-[#19B0DD]/20">Shorts</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[#0F1D4A] border-[#19B0DD]/30">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Rocket className="w-5 h-5 text-[#19B0DD]" />
                Finalize & Activate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-1">
                  <p className="text-lg font-bold text-white">Campaign Budget: $500.00</p>
                  <p className="text-sm text-gray-400">Includes 50 distributors max. and platform hosting.</p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]">Save Draft</Button>
                  <Button className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Pay & Activate
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </DashboardLayout>
  );
}