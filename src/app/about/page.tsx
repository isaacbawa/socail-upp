import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Video, BarChart3, ShieldCheck, Workflow, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
    return (
        <div className="flex min-h-screen flex-col bg-[#11141A] text-white">
            <header className="sticky top-0 z-50 flex h-20 items-center justify-between border-b border-[#19B0DD]/10 bg-[#11141A]/80 px-6 backdrop-blur-md">
                <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#19B0DD] text-xl font-bold text-white">CS</div>
                    <span className="text-2xl font-bold tracking-tight text-white">ClipStream Pro</span>
                </div>
                <div className="flex items-center gap-3">
                    <Link href="/">
                        <Button variant="outline" className="border-white/15 text-white hover:bg-white/5">Campaign Feed</Button>
                    </Link>
                    <Link href="/studio">
                        <Button className="bg-[#19B0DD] px-6 font-bold text-white hover:bg-[#19B0DD]/90">Open Platform</Button>
                    </Link>
                </div>
            </header>

            <section className="relative overflow-hidden py-24">
                <div className="absolute left-1/2 top-0 -z-10 h-full w-full -translate-x-1/2 opacity-20">
                    <div className="absolute left-1/2 top-0 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-[#19B0DD] opacity-30 blur-[120px] mix-blend-screen" />
                </div>
                <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
                    <div className="space-y-8">
                        <Badge variant="secondary" className="rounded-full border-[#19B0DD]/30 bg-[#19B0DD]/10 px-4 py-1 text-sm text-[#19B0DD]">
                            Production Content Distribution
                        </Badge>
                        <h1 className="text-5xl font-bold leading-tight text-white lg:text-7xl">
                            Control Every
                            <br />
                            <span className="bg-gradient-to-r from-[#19B0DD] to-white bg-clip-text text-transparent">Campaign-to-Payout Step.</span>
                        </h1>
                        <p className="max-w-lg text-xl leading-relaxed text-gray-400">
                            Built for auditable scale: owners configure strict rules, distributors create compliant clips, the system tracks outcomes, and attribution drives payout decisions.
                        </p>
                        <div className="flex flex-col gap-4 sm:flex-row">
                            <Link href="/owner/campaigns/new">
                                <Button className="group flex h-14 items-center gap-2 bg-[#19B0DD] px-8 text-lg font-bold text-white hover:bg-[#19B0DD]/90">
                                    Launch Campaign <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                                </Button>
                            </Link>
                            <Link href="/distributor/feed">
                                <Button variant="outline" className="h-14 border-white/10 px-8 text-lg font-medium text-white hover:bg-white/5">
                                    Join as Distributor
                                </Button>
                            </Link>
                        </div>
                        <div className="grid max-w-lg grid-cols-2 gap-4">
                            <div className="rounded-xl border border-[#19B0DD]/20 bg-[#0F1D4A]/30 p-4">
                                <p className="text-xs text-gray-400">Primary Metric</p>
                                <p className="text-2xl font-semibold text-white">Views</p>
                            </div>
                            <div className="rounded-xl border border-[#19B0DD]/20 bg-[#0F1D4A]/30 p-4">
                                <p className="text-xs text-gray-400">Attribution</p>
                                <p className="text-2xl font-semibold text-white">Immutable</p>
                            </div>
                        </div>
                    </div>
                    <div className="grid gap-4">
                        <Card className="border-[#19B0DD]/20 bg-[#0F1D4A]/80 backdrop-blur-xl">
                            <CardContent className="space-y-4 p-6">
                                <p className="text-xs uppercase tracking-[0.2em] text-[#19B0DD]">Core Lifecycle</p>
                                <div className="space-y-3">
                                    {[
                                        'Campaign configuration with non-negotiable editing/platform rules',
                                        'Distributor clip creation with automatic compliance enforcement',
                                        'Platform URL submission validation and immutable linkage',
                                        'Metric snapshots and payout eligibility attribution',
                                    ].map((item) => (
                                        <div key={item} className="flex items-start gap-2 text-sm text-gray-200">
                                            <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#19B0DD]" />
                                            <span>{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-[#19B0DD]/20 bg-[#0F1D4A]/80 backdrop-blur-xl">
                            <CardContent className="p-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="rounded-lg bg-[#11141A] p-4">
                                        <p className="text-xs text-gray-400">Tracking Frequency</p>
                                        <p className="text-lg font-semibold text-white">48h high, then reduced</p>
                                    </div>
                                    <div className="rounded-lg bg-[#11141A] p-4">
                                        <p className="text-xs text-gray-400">Workflow Coverage</p>
                                        <p className="text-lg font-semibold text-white">End-to-End</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </section>

            <section className="bg-[#0F1D4A]/30 py-24">
                <div className="mx-auto max-w-7xl px-6">
                    <div className="mx-auto mb-20 max-w-3xl space-y-4 text-center">
                        <h2 className="text-4xl font-bold text-white">Distribution-First Infrastructure</h2>
                        <p className="text-lg text-gray-400">Every module exists to enforce Content to Clip to Distribution to Tracking to Payment.</p>
                    </div>

                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
                        {[
                            {
                                icon: ShieldCheck,
                                title: 'Campaign Controls',
                                desc: 'Draft to paid to active lifecycle with strict rules and distributor limits.',
                            },
                            {
                                icon: Video,
                                title: 'Clip Pipeline',
                                desc: '9:16 clip creation, captions, overlays, and rule-level compliance checks.',
                            },
                            {
                                icon: Workflow,
                                title: 'Submission Validation',
                                desc: 'Distributor post URL validation, platform detection, and linkage to campaign.',
                            },
                            {
                                icon: BarChart3,
                                title: 'Attribution & Metrics',
                                desc: 'Immutable performance snapshots tied to campaign, distributor, and clip.',
                            },
                        ].map((feature) => (
                            <Card key={feature.title} className="group space-y-4 border-[#19B0DD]/10 bg-[#11141A] p-6 transition-all hover:border-[#19B0DD]/30">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#19B0DD]/10 text-[#19B0DD] transition-transform group-hover:scale-110">
                                    <feature.icon className="h-6 w-6" />
                                </div>
                                <h3 className="text-xl font-bold text-white">{feature.title}</h3>
                                <p className="text-sm leading-relaxed text-gray-400">{feature.desc}</p>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            <footer className="border-t border-white/5 bg-[#11141A] py-20">
                <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 md:grid-cols-4">
                    <div className="col-span-1 space-y-6 md:col-span-2">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#19B0DD] font-bold text-white">CS</div>
                            <span className="text-xl font-bold tracking-tight text-white">ClipStream Pro</span>
                        </div>
                        <p className="max-w-sm text-gray-500">
                            Distribution operations platform for enterprise-grade campaign control, clip compliance, and post-performance attribution.
                        </p>
                    </div>
                    <div>
                        <h4 className="mb-6 font-bold text-white">Platform</h4>
                        <ul className="space-y-4 text-sm text-gray-500">
                            <li><Link href="/" className="transition-colors hover:text-white">Campaign Feed</Link></li>
                            <li><Link href="/owner/campaigns/new" className="transition-colors hover:text-white">Start Campaign</Link></li>
                            <li><Link href="/studio" className="transition-colors hover:text-white">Studio</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="mb-6 font-bold text-white">Support</h4>
                        <ul className="space-y-4 text-sm text-gray-500">
                            <li className="text-gray-400">Platforms: TikTok / Instagram / YouTube Shorts</li>
                            <li className="text-gray-400">Primary metric: Views</li>
                            <li className="text-gray-400">Payments: Stripe + Paystack</li>
                        </ul>
                    </div>
                </div>
            </footer>
        </div>
    );
}
