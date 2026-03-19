"use client";

import React, { useState, useRef, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Scissors, 
  Type, 
  Maximize2, 
  Download, 
  Captions, 
  Sparkles,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Video,
  Layers,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { ScrollArea } from '@/components/ui/scroll-area';
import { generateClipCaptions } from '@/ai/flows/generate-clip-captions';

export default function EditorPage({ params }: { params: { id: string } }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [captions, setCaptions] = useState<string[]>([]);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  const [exporting, setExporting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleGenerateCaptions = async () => {
    setIsGeneratingCaptions(true);
    try {
      // In a real app, we'd pass the actual video data URI
      // For the demo, we use a placeholder call
      const result = await generateClipCaptions({ 
        videoDataUri: "data:video/mp4;base64,demo" 
      });
      setCaptions(result.captions.split('. ').filter(c => c.length > 0));
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingCaptions(false);
    }
  };

  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      alert("Clip exported and ready for publishing!");
    }, 3000);
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-12rem)] flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-white">Clip Editor</h1>
            <Badge variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]">Campaign: #CS-{params.id}</Badge>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]">Cancel</Button>
            <Button 
              className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white"
              onClick={handleExport}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'Export & Finalize'}
            </Button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
          {/* Left Panel: Tools */}
          <Card className="bg-[#0F1D4A]/50 border-[#19B0DD]/10 flex flex-col">
            <div className="p-4 border-b border-[#19B0DD]/10 font-bold text-sm uppercase tracking-wider text-gray-400">Tools</div>
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Scissors className="w-4 h-4 text-[#19B0DD]" /> Trim & Split
                </Button>
                <Button 
                  variant="ghost" 
                  className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white"
                  onClick={handleGenerateCaptions}
                  disabled={isGeneratingCaptions}
                >
                  <Captions className="w-4 h-4 text-[#19B0DD]" /> 
                  {isGeneratingCaptions ? 'Generating...' : 'Auto-Captions'}
                  <Sparkles className="w-3 h-3 text-[#19B0DD] ml-auto animate-pulse" />
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Type className="w-4 h-4 text-[#19B0DD]" /> Text Overlays
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Video className="w-4 h-4 text-[#19B0DD]" /> Reaction Camera
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Layers className="w-4 h-4 text-[#19B0DD]" /> Transitions
                </Button>
                <Button variant="ghost" className="w-full justify-start gap-3 hover:bg-[#19B0DD]/10 text-white">
                  <Maximize2 className="w-4 h-4 text-[#19B0DD]" /> Resize (9:16)
                </Button>
              </div>
            </ScrollArea>
          </Card>

          {/* Center: Preview */}
          <Card className="lg:col-span-2 bg-[#11141A] border-[#19B0DD]/10 overflow-hidden flex flex-col">
            <div className="flex-1 relative flex items-center justify-center group">
              <video 
                ref={videoRef}
                src="https://www.w3schools.com/html/mov_bbb.mp4" 
                className="max-h-full max-w-full"
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              />
              
              {/* Floating Caption Preview */}
              {captions.length > 0 && (
                <div className="absolute bottom-16 left-0 right-0 px-8 text-center">
                  <p className="bg-black/80 text-white px-4 py-2 rounded-lg text-lg font-bold inline-block border border-white/10">
                    {captions[Math.floor(currentTime % captions.length)]}
                  </p>
                </div>
              )}

              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                <Button size="icon" className="w-16 h-16 rounded-full bg-[#19B0DD] pointer-events-auto shadow-2xl" onClick={togglePlay}>
                  {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                </Button>
              </div>
            </div>

            <div className="bg-[#0F1D4A] p-4 border-t border-[#19B0DD]/10">
              <div className="flex items-center gap-4 mb-4">
                <span className="text-xs font-mono text-gray-400">00:{Math.floor(currentTime).toString().padStart(2, '0')}:00</span>
                <Slider 
                  defaultValue={[0]} 
                  max={100} 
                  step={1} 
                  className="flex-1"
                />
                <span className="text-xs font-mono text-gray-400">00:32:00</span>
              </div>
              <div className="flex items-center justify-center gap-6">
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white"><SkipBack /></Button>
                <Button variant="secondary" size="icon" className="bg-[#19B0DD]/10 text-[#19B0DD] hover:bg-[#19B0DD]/20" onClick={togglePlay}>
                  {isPlaying ? <Pause /> : <Play />}
                </Button>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white"><SkipForward /></Button>
              </div>
            </div>
          </Card>

          {/* Right Panel: Campaign Rules & Export */}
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
                      <CheckCircle className="w-4 h-4" /> Duration (15-60s)
                    </div>
                    <div className="flex items-center gap-2 text-sm text-amber-500">
                      <AlertCircle className="w-4 h-4" /> Music (Copyright free needed)
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#11141A] border border-[#19B0DD]/10 space-y-2">
                  <p className="text-xs font-bold text-white uppercase tracking-widest">Original Summary</p>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    This video covers the latest advancements in Ultra-Tech X, focusing on the new processor architecture and battery innovations.
                  </p>
                </div>

                {captions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Script / Captions</p>
                    <div className="space-y-2">
                      {captions.map((cap, i) => (
                        <div key={i} className="text-xs p-2 bg-[#11141A] rounded border border-[#19B0DD]/5 text-gray-300">
                          {cap}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}