import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Video, Users, BarChart3, ShieldCheck, Play } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function Home() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'campaign-1') || PlaceHolderImages[0];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="px-6 h-20 flex items-center justify-between border-b border-[#19B0DD]/10 bg-[#11141A]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-[#19B0DD] flex items-center justify-center font-bold text-white text-xl">CS</div>
          <span className="text-2xl font-bold tracking-tight text-white">ClipStream Pro</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
          <Link href="#features" className="hover:text-[#19B0DD] transition-colors">Features</Link>
          <Link href="#pricing" className="hover:text-[#19B0DD] transition-colors">Pricing</Link>
          <Link href="/distributor/feed" className="hover:text-[#19B0DD] transition-colors">Marketplace</Link>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" className="text-white hover:bg-white/5">Login</Button>
          </Link>
          <Link href="/dashboard">
            <Button className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white font-bold px-6">Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 opacity-20">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-[#19B0DD] rounded-full blur-[120px] mix-blend-screen opacity-30" />
        </div>
        
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <Badge variant="secondary" className="bg-[#19B0DD]/10 text-[#19B0DD] border-[#19B0DD]/30 px-4 py-1 text-sm rounded-full">
              Scale Your Distribution
            </Badge>
            <h1 className="text-5xl lg:text-7xl font-bold leading-tight text-white">
              Your Content, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#19B0DD] to-white">Distributed by 1,000s.</span>
            </h1>
            <p className="text-xl text-gray-400 max-w-lg leading-relaxed">
              Enable an army of creators to transform your long-form content into viral clips. Controlled, tracked, and scalable.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/owner/campaigns/new">
                <Button className="h-14 px-8 bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white text-lg font-bold flex items-center gap-2 group">
                  Launch a Campaign <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/distributor/feed">
                <Button variant="outline" className="h-14 px-8 border-white/10 text-white text-lg font-medium hover:bg-white/5">
                  Become a Distributor
                </Button>
              </Link>
            </div>
            <div className="flex items-center gap-6 pt-4">
              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="w-10 h-10 rounded-full border-2 border-[#11141A] bg-gray-800 overflow-hidden relative">
                    <Image 
                      src={`https://picsum.photos/seed/user${i}/40/40`} 
                      alt="user" 
                      fill 
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
              <p className="text-sm text-gray-500 font-medium">Joined by 2.4k+ creators this week</p>
            </div>
          </div>
          
          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#19B0DD] to-[#0F1D4A] rounded-2xl blur-2xl opacity-20" />
            <Card className="bg-[#0F1D4A]/80 border-[#19B0DD]/20 relative overflow-hidden backdrop-blur-xl">
              <div className="aspect-video relative group cursor-pointer">
                <Image 
                  src={heroImage.imageUrl} 
                  alt={heroImage.description} 
                  fill
                  className="object-cover"
                  data-ai-hint={heroImage.imageHint}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-all">
                  <div className="w-20 h-20 rounded-full bg-[#19B0DD] flex items-center justify-center text-white shadow-2xl">
                    <Play className="w-10 h-10 fill-current ml-2" />
                  </div>
                </div>
              </div>
              <CardContent className="p-8">
                <div className="grid grid-cols-3 gap-8">
                  <div className="space-y-1">
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Active clips</p>
                    <p className="text-2xl font-bold text-white">12.4k</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Total Views</p>
                    <p className="text-2xl font-bold text-white">42.8M</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Growth</p>
                    <p className="text-2xl font-bold text-emerald-400">+342%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-[#0F1D4A]/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <h2 className="text-4xl font-bold text-white">Distribution-First Infrastructure</h2>
            <p className="text-gray-400 text-lg">Every feature built to support Content → Clip → Distribution → Tracking.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { 
                icon: ShieldCheck, 
                title: 'Controlled Access', 
                desc: 'Set strict usage rules, allowed platforms, and edit constraints.' 
              },
              { 
                icon: Video, 
                title: 'AI Clip Studio', 
                desc: 'Native editor with AI captions, reaction modes, and vertical resizing.' 
              },
              { 
                icon: BarChart3, 
                title: 'Live Tracking', 
                desc: 'Real-time performance fetching from TikTok, YT Shorts, and Reels.' 
              },
              { 
                icon: Users, 
                title: 'Scalable Network', 
                desc: 'Connect with thousands of micro-distributors to boost reach.' 
              }
            ].map((feature, i) => (
              <Card key={i} className="bg-[#11141A] border-[#19B0DD]/10 hover:border-[#19B0DD]/30 transition-all p-6 space-y-4 group">
                <div className="w-12 h-12 rounded-xl bg-[#19B0DD]/10 flex items-center justify-center text-[#19B0DD] group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-24 border-y border-[#19B0DD]/10">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-xs font-bold text-[#19B0DD] uppercase tracking-[0.2em] mb-12">Trusted by Global Brands</p>
          <div className="flex flex-wrap justify-center items-center gap-12 md:gap-24 opacity-30 grayscale invert">
            {['TechWorld', 'GamerFlux', 'LifeVibe', 'StreamScale', 'ClipCloud'].map(brand => (
              <span key={brand} className="text-3xl font-black text-white">{brand}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 bg-[#11141A] border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#19B0DD] flex items-center justify-center font-bold text-white">CS</div>
              <span className="text-xl font-bold tracking-tight text-white">ClipStream Pro</span>
            </div>
            <p className="text-gray-500 max-w-sm">
              The world's leading distribution platform for modern content creators and enterprise brands.
            </p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">Platform</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              <li><Link href="/distributor/feed" className="hover:text-white transition-colors">Find Campaigns</Link></li>
              <li><Link href="/owner/campaigns/new" className="hover:text-white transition-colors">Start Campaign</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Success Stories</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-6">Support</h4>
            <ul className="space-y-4 text-gray-500 text-sm">
              <li><Link href="#" className="hover:text-white transition-colors">Help Center</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">API Docs</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 pt-20 mt-20 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-gray-600 text-xs">© 2024 ClipStream Pro. All rights reserved.</p>
          <div className="flex gap-6 text-gray-600 text-xs">
            <Link href="#" className="hover:text-white">Twitter</Link>
            <Link href="#" className="hover:text-white">LinkedIn</Link>
            <Link href="#" className="hover:text-white">Instagram</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
