import Link from 'next/link';
import { ADD_ONS, DISTRIBUTOR_PAYOUT, PRICING_TIERS } from '@/lib/pricing';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const tierOrder = ['TIER_1', 'TIER_2', 'TIER_3'] as const;
const addOnOrder = ['LIGHT_BOOST', 'MEDIUM_BOOST', 'AGGRESSIVE_BOOST'] as const;

export default function PricingPage() {
    return (
        <main className="min-h-screen bg-[#0C1018] px-4 py-12 text-white sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-12">
                <section className="space-y-4 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#19B0DD]">Big Creator Pricing</p>
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Choose your campaign growth plan</h1>
                    <p className="mx-auto max-w-3xl text-sm text-slate-300 sm:text-base">
                        Publish campaigns to TikTok, Instagram, Facebook, and YouTube Shorts through verified distributors.
                        Set your payout per 1,000 views from GH₵{DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS} and above.
                    </p>
                </section>

                <section className="grid gap-6 md:grid-cols-3">
                    {tierOrder.map((tierId) => {
                        const tier = PRICING_TIERS[tierId];

                        return (
                            <Card
                                key={tier.id}
                                className="border-[#19B0DD]/20 bg-gradient-to-b from-[#0F1D4A]/70 to-[#0C1018]"
                            >
                                <CardHeader>
                                    <CardTitle className="text-xl text-white">{tier.name}</CardTitle>
                                    <CardDescription className="text-slate-300">
                                        GH₵{tier.priceGHS} per campaign
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-1 rounded-md bg-black/20 p-3 text-sm text-slate-200">
                                        <p>Up to {tier.maxCreators} creators</p>
                                        <p>Listed for {tier.durationDays} days</p>
                                    </div>

                                    <ul className="space-y-2 text-sm text-slate-300">
                                        {tier.features.map((feature) => (
                                            <li key={feature}>• {feature}</li>
                                        ))}
                                    </ul>

                                    <Button asChild className="w-full bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90">
                                        <Link href="/owner/campaigns/new">Choose {tier.name}</Link>
                                    </Button>
                                </CardContent>
                            </Card>
                        );
                    })}
                </section>

                <section className="space-y-4">
                    <h2 className="text-2xl font-semibold text-white">Optional Visibility Add-ons</h2>
                    <div className="grid gap-4 md:grid-cols-3">
                        {addOnOrder.map((addOnId) => {
                            const addOn = ADD_ONS[addOnId];
                            return (
                                <Card key={addOn.id} className="border-[#19B0DD]/20 bg-[#0F1D4A]/45">
                                    <CardHeader>
                                        <CardTitle className="text-lg text-white">{addOn.name}</CardTitle>
                                        <CardDescription className="text-slate-300">GH₵{addOn.priceGHS}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-slate-300">{addOn.description}</p>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </section>

                <section className="rounded-2xl border border-[#19B0DD]/20 bg-[#0F1D4A]/35 p-6">
                    <h3 className="text-xl font-semibold text-white">Distributor Incentive Rule</h3>
                    <p className="mt-2 text-sm text-slate-300">
                        Distributors are paid by total tracked views. Earnings are calculated as:
                    </p>
                    <p className="mt-2 rounded-md bg-black/20 p-3 font-mono text-sm text-[#8EE9FF]">
                        earnings = (views / 1000) × payoutRatePerThousandViews
                    </p>
                    <p className="mt-3 text-sm text-slate-300">
                        Example: GH₵10 per 1,000 views with 6,000 views gives GH₵60.
                    </p>
                </section>
            </div>
        </main>
    );
}