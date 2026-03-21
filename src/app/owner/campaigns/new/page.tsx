"use client";

import React, { useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Link as LinkIcon,
    ShieldCheck,
    CreditCard,
    Rocket,
    Coins,
} from 'lucide-react';
import { ADD_ONS, DISTRIBUTOR_PAYOUT, PRICING_TIERS, calculateCampaignTotalGHS, type AddOnId, type PricingTierId } from '@/lib/pricing';

type Platform = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';

const availablePlatforms: { label: string; value: Platform }[] = [
    { label: 'TikTok', value: 'TIKTOK' },
    { label: 'Instagram', value: 'INSTAGRAM' },
    { label: 'YouTube Shorts', value: 'YOUTUBE_SHORTS' },
    { label: 'Facebook', value: 'FACEBOOK' },
];

const pricingTierOrder: PricingTierId[] = ['TIER_1', 'TIER_2', 'TIER_3'];
const addOnOrder: AddOnId[] = ['LIGHT_BOOST', 'MEDIUM_BOOST', 'AGGRESSIVE_BOOST'];

export default function NewCampaignPage() {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [contentMode, setContentMode] = useState<'LONG_FORM' | 'PRE_CLIPPED'>('LONG_FORM');
    const [selectedLongFormFile, setSelectedLongFormFile] = useState<File | null>(null);
    const [selectedPreClippedFiles, setSelectedPreClippedFiles] = useState<File[]>([]);
    const [uploadedAssetUrls, setUploadedAssetUrls] = useState<string[]>([]);
    const [isUploadingAssets, setIsUploadingAssets] = useState(false);

    const [pricingTier, setPricingTier] = useState<PricingTierId>('TIER_1');
    const [selectedAddOns, setSelectedAddOns] = useState<AddOnId[]>([]);
    const [payoutRatePerThousandViews, setPayoutRatePerThousandViews] = useState<number>(DISTRIBUTOR_PAYOUT.DEFAULT_GHS_PER_1K_VIEWS);

    const [captionsAllowed, setCaptionsAllowed] = useState(true);
    const [voiceoverAllowed, setVoiceoverAllowed] = useState(false);
    const [overlayTextAllowed, setOverlayTextAllowed] = useState(true);
    const [reactionAllowed, setReactionAllowed] = useState(true);
    const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['TIKTOK', 'INSTAGRAM']);

    const [campaignId, setCampaignId] = useState<string | null>(null);
    const [isAdminUser, setIsAdminUser] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isActivating, setIsActivating] = useState(false);
    const [paymentProvider, setPaymentProvider] = useState<'STRIPE' | 'PAYSTACK'>('PAYSTACK');
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const selectedTierConfig = PRICING_TIERS[pricingTier];
    const maxDistributors = selectedTierConfig.maxCreators;
    const durationDays = selectedTierConfig.durationDays;
    const feeAmountGHS = useMemo(
        () => calculateCampaignTotalGHS(pricingTier, selectedAddOns),
        [pricingTier, selectedAddOns],
    );

    const togglePlatform = (platform: Platform) => {
        setSelectedPlatforms((current) => {
            if (current.includes(platform)) {
                return current.filter((p) => p !== platform);
            }
            return [...current, platform];
        });
    };

    const toggleAddOn = (addOn: AddOnId) => {
        setSelectedAddOns((current) => {
            if (current.includes(addOn)) {
                return current.filter((item) => item !== addOn);
            }
            return [...current, addOn];
        });
    };

    React.useEffect(() => {
        const loadRole = async () => {
            try {
                const response = await fetch('/api/studio/role', { method: 'GET' });
                if (!response.ok) return;

                const body = (await response.json()) as {
                    data?: { role?: 'OWNER' | 'DISTRIBUTOR' | 'ADMIN' };
                };

                setIsAdminUser(body.data?.role === 'ADMIN');
            } catch {
                // Non-blocking: default owner flow remains available.
            }
        };

        void loadRole();
    }, []);

    const createCampaign = async () => {
        if (title.trim().length < 6) {
            setError('Campaign title must be at least 6 characters.');
            return;
        }

        if (description.trim().length < 20) {
            setError('Description must be at least 20 characters.');
            return;
        }

        if (contentMode === 'LONG_FORM' && !selectedLongFormFile && uploadedAssetUrls.length === 0) {
            setError('Upload one long-form source video.');
            return;
        }

        if (contentMode === 'PRE_CLIPPED' && selectedPreClippedFiles.length === 0 && uploadedAssetUrls.length === 0) {
            setError('Upload at least one pre-clipped video.');
            return;
        }

        if (selectedPlatforms.length === 0) {
            setError('Select at least one platform for campaign distribution.');
            return;
        }

        if (payoutRatePerThousandViews < DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS) {
            setError(`Payout rate must be at least GH${String.fromCharCode(0x20b5)}${DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS} per 1,000 views.`);
            return;
        }

        setIsCreating(true);
        setError(null);
        setMessage(null);

        try {
            let assetUrls = uploadedAssetUrls;

            const pendingFiles = contentMode === 'LONG_FORM'
                ? (selectedLongFormFile ? [selectedLongFormFile] : [])
                : selectedPreClippedFiles;

            if (pendingFiles.length > 0) {
                setIsUploadingAssets(true);
                const uploadFormData = new FormData();
                pendingFiles.forEach((file) => uploadFormData.append('files', file));

                const uploadResponse = await fetch('/api/media/upload', {
                    method: 'POST',
                    body: uploadFormData,
                });

                const uploadBody = await uploadResponse.json() as {
                    error?: string;
                    data?: { uploaded?: Array<{ mediaRef: string; accessUrl: string }> };
                };

                if (!uploadResponse.ok) {
                    setError(uploadBody.error ?? 'Failed to upload media files.');
                    return;
                }

                const uploaded = uploadBody.data?.uploaded?.map((item) => item.mediaRef) ?? [];
                if (uploaded.length === 0) {
                    setError('Upload succeeded but no media URL was returned.');
                    return;
                }

                assetUrls = uploaded;
                setUploadedAssetUrls(uploaded);
            }

            if (assetUrls.length === 0) {
                setError('No uploaded media found. Please upload your videos first.');
                return;
            }

            const response = await fetch('/api/campaigns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ownerId: 'owner_authed',
                    title,
                    description,
                    contentInputType: 'UPLOAD',
                    contentUrl: contentMode === 'LONG_FORM' ? assetUrls[0] : JSON.stringify(assetUrls),
                    rules: {
                        clipOnly: true,
                        captionsAllowed,
                        voiceoverAllowed,
                        overlayTextAllowed,
                        reactionAllowed,
                        allowedPlatforms: selectedPlatforms,
                    },
                    maxDistributors,
                    durationDays,
                    feeAmount: feeAmountGHS,
                    currency: 'GHS',
                    pricingTier,
                    selectedAddOns,
                    payoutRatePerThousandViews,
                }),
            });

            let data: { data?: { id: string }; error?: string } = {};
            const rawBody = await response.text();
            if (rawBody.trim()) {
                try {
                    data = JSON.parse(rawBody) as { data?: { id: string }; error?: string };
                } catch {
                    data = {};
                }
            }

            if (!response.ok || !data.data) {
                setError(data.error ?? `Failed to create campaign (HTTP ${response.status}).`);
                return;
            }

            setCampaignId(data.data.id);
            setSelectedLongFormFile(null);
            setSelectedPreClippedFiles([]);
            setMessage(isAdminUser
                ? 'Campaign created as draft. Click Activate Campaign to publish immediately as admin.'
                : 'Campaign created as draft. Continue with payment to activate.');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unexpected error creating campaign.');
        } finally {
            setIsUploadingAssets(false);
            setIsCreating(false);
        }
    };

    const activateCampaign = async () => {
        if (!campaignId) return;

        setIsActivating(true);
        setError(null);

        try {
            const response = await fetch('/api/payments/initialize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    campaignId,
                    provider: paymentProvider,
                }),
            });

            let data: {
                error?: string;
                data?: {
                    checkoutUrl?: string | null;
                    activated?: boolean;
                };
            } = {};
            const rawBody = await response.text();
            if (rawBody.trim()) {
                try {
                    data = JSON.parse(rawBody) as {
                        error?: string;
                        data?: {
                            checkoutUrl?: string | null;
                            activated?: boolean;
                        };
                    };
                } catch {
                    data = {};
                }
            }

            if (!response.ok) {
                setError(data.error ?? 'Activation failed.');
                return;
            }

            if (data.data?.activated) {
                setMessage('Campaign activated successfully (admin payment bypass).');
                return;
            }

            const checkoutUrl = data.data?.checkoutUrl;
            if (!checkoutUrl) {
                setError('Payment initialization returned no checkout URL.');
                return;
            }

            window.location.href = checkoutUrl;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unexpected error activating campaign.');
        } finally {
            setIsActivating(false);
        }
    };

    return (
        <DashboardLayout roleOverride="OWNER">
            <div className="mx-auto max-w-5xl space-y-8">
                <div>
                    <h1 className="mb-2 text-3xl font-bold text-white">Create Distribution Campaign</h1>
                    <p className="text-gray-400">
                        Choose your pricing tier, optional boost add-ons, distributor payout rate, and platform rules.
                    </p>
                </div>

                <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <LinkIcon className="h-5 w-5 text-[#19B0DD]" />
                                Primary Content
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                Upload videos directly from your device or cloud-mounted file picker.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-3 md:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setContentMode('LONG_FORM');
                                        setSelectedPreClippedFiles([]);
                                        setUploadedAssetUrls([]);
                                    }}
                                    className={`rounded-md border px-4 py-3 text-left text-sm ${contentMode === 'LONG_FORM'
                                        ? 'border-[#19B0DD] bg-[#19B0DD]/10 text-white'
                                        : 'border-[#19B0DD]/20 bg-[#11141A]/60 text-gray-300'
                                        }`}
                                >
                                    <p className="font-semibold">Long-form source</p>
                                    <p className="mt-1 text-xs text-gray-400">Distributors clip segments in editor.</p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setContentMode('PRE_CLIPPED');
                                        setSelectedLongFormFile(null);
                                        setUploadedAssetUrls([]);
                                    }}
                                    className={`rounded-md border px-4 py-3 text-left text-sm ${contentMode === 'PRE_CLIPPED'
                                        ? 'border-[#19B0DD] bg-[#19B0DD]/10 text-white'
                                        : 'border-[#19B0DD]/20 bg-[#11141A]/60 text-gray-300'
                                        }`}
                                >
                                    <p className="font-semibold">Pre-clipped uploads</p>
                                    <p className="mt-1 text-xs text-gray-400">Owner provides ready-to-distribute clips.</p>
                                </button>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="video-url">
                                    {contentMode === 'LONG_FORM' ? 'Upload Long-form Source Video' : 'Upload Pre-clipped Videos'}
                                </Label>
                                {contentMode === 'LONG_FORM' ? (
                                    <input
                                        id="video-url"
                                        type="file"
                                        accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                                        className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm text-white file:mr-3 file:rounded file:border-0 file:bg-[#19B0DD] file:px-3 file:py-1 file:text-white"
                                        onChange={(event) => {
                                            const file = event.target.files?.[0] ?? null;
                                            setSelectedLongFormFile(file);
                                            setUploadedAssetUrls([]);
                                        }}
                                    />
                                ) : (
                                    <input
                                        id="video-url"
                                        type="file"
                                        accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                                        multiple
                                        className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm text-white file:mr-3 file:rounded file:border-0 file:bg-[#19B0DD] file:px-3 file:py-1 file:text-white"
                                        onChange={(event) => {
                                            const files = Array.from(event.target.files ?? []);
                                            setSelectedPreClippedFiles(files);
                                            setUploadedAssetUrls([]);
                                        }}
                                    />
                                )}

                                <p className="text-xs text-gray-400">
                                    Supported: MP4, WEBM, MOV, MKV. Max size per file: 250MB.
                                </p>

                                {contentMode === 'LONG_FORM' && selectedLongFormFile ? (
                                    <p className="text-xs text-[#8EE9FF]">Selected: {selectedLongFormFile.name}</p>
                                ) : null}

                                {contentMode === 'PRE_CLIPPED' && selectedPreClippedFiles.length > 0 ? (
                                    <div className="space-y-1 text-xs text-[#8EE9FF]">
                                        <p>{selectedPreClippedFiles.length} file(s) selected:</p>
                                        {selectedPreClippedFiles.slice(0, 4).map((file) => (
                                            <p key={file.name}>{file.name}</p>
                                        ))}
                                        {selectedPreClippedFiles.length > 4 ? (
                                            <p>...and {selectedPreClippedFiles.length - 4} more.</p>
                                        ) : null}
                                    </div>
                                ) : null}

                                {uploadedAssetUrls.length > 0 ? (
                                    <div className="space-y-1 text-xs text-emerald-400">
                                        <p>{uploadedAssetUrls.length} video(s) uploaded and ready for campaign.</p>
                                    </div>
                                ) : null}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="title">Campaign Title</Label>
                                <Input
                                    id="title"
                                    placeholder="e.g. Product Launch Wave"
                                    className="border-[#19B0DD]/20 bg-[#11141A]"
                                    value={title}
                                    onChange={(event) => setTitle(event.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="description">Brief Description for Distributors</Label>
                                <Textarea
                                    id="description"
                                    placeholder="Describe what distributors should emphasize."
                                    className="h-32 border-[#19B0DD]/20 bg-[#11141A]"
                                    value={description}
                                    onChange={(event) => setDescription(event.target.value)}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <Coins className="h-5 w-5 text-[#19B0DD]" />
                                Pricing and Incentives
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                Campaign fee is auto-calculated from pricing tier + selected add-ons.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-3">
                                {pricingTierOrder.map((tierId) => {
                                    const tier = PRICING_TIERS[tierId];
                                    const selected = pricingTier === tierId;
                                    return (
                                        <button
                                            type="button"
                                            key={tier.id}
                                            onClick={() => setPricingTier(tierId)}
                                            className={`rounded-lg border p-4 text-left transition ${selected
                                                    ? 'border-[#19B0DD] bg-[#19B0DD]/10'
                                                    : 'border-[#19B0DD]/20 bg-[#11141A]/60 hover:border-[#19B0DD]/50'
                                                }`}
                                        >
                                            <p className="text-sm font-semibold text-white">{tier.name}</p>
                                            <p className="mt-1 text-lg font-bold text-[#8EE9FF]">GH{String.fromCharCode(0x20b5)}{tier.priceGHS}</p>
                                            <p className="mt-2 text-xs text-gray-400">
                                                Up to {tier.maxCreators} creators • {tier.durationDays} days
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="space-y-3 rounded-md border border-[#19B0DD]/20 bg-[#11141A]/60 p-4">
                                <p className="text-sm font-semibold text-white">Optional Add-ons</p>
                                <div className="grid gap-3 md:grid-cols-3">
                                    {addOnOrder.map((addOnId) => {
                                        const addOn = ADD_ONS[addOnId];
                                        const checked = selectedAddOns.includes(addOnId);
                                        return (
                                            <label key={addOn.id} className="inline-flex cursor-pointer items-start gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-3 text-sm">
                                                <Checkbox
                                                    checked={checked}
                                                    onCheckedChange={() => toggleAddOn(addOnId)}
                                                />
                                                <span>
                                                    <span className="block font-medium text-white">{addOn.name} (GH{String.fromCharCode(0x20b5)}{addOn.priceGHS})</span>
                                                    <span className="block text-xs text-gray-400">{addOn.description}</span>
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="space-y-2">
                                    <Label>Max creators (from tier)</Label>
                                    <Input value={maxDistributors} readOnly className="border-[#19B0DD]/20 bg-[#11141A]" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Duration days (from tier)</Label>
                                    <Input value={durationDays} readOnly className="border-[#19B0DD]/20 bg-[#11141A]" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Total Campaign Fee</Label>
                                    <Input value={`GH${String.fromCharCode(0x20b5)}${feeAmountGHS.toLocaleString()}`} readOnly className="border-[#19B0DD]/20 bg-[#11141A] text-[#8EE9FF]" />
                                </div>
                            </div>

                            <div className="space-y-2 rounded-md border border-[#19B0DD]/20 bg-[#11141A]/60 p-4">
                                <Label htmlFor="payout-rate">Distributor payout rate (GH{String.fromCharCode(0x20b5)} per 1,000 views)</Label>
                                <Input
                                    id="payout-rate"
                                    type="number"
                                    min={DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS}
                                    value={payoutRatePerThousandViews}
                                    onChange={(event) => setPayoutRatePerThousandViews(Number(event.target.value))}
                                    className="border-[#19B0DD]/20 bg-[#11141A]"
                                />
                                <p className="text-xs text-gray-400">
                                    Minimum allowed is GH{String.fromCharCode(0x20b5)}{DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS} per 1,000 views.
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <ShieldCheck className="h-5 w-5 text-[#19B0DD]" />
                                Usage Rules and Platforms
                            </CardTitle>
                            <CardDescription className="text-gray-400">Define creator edit permissions and publishing channels.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <label className="inline-flex items-center gap-2 text-sm">
                                    <Checkbox id="rule-captions" checked={captionsAllowed} onCheckedChange={(value) => setCaptionsAllowed(Boolean(value))} />
                                    <span>Custom captions allowed</span>
                                </label>
                                <label className="inline-flex items-center gap-2 text-sm">
                                    <Checkbox id="rule-voiceover" checked={voiceoverAllowed} onCheckedChange={(value) => setVoiceoverAllowed(Boolean(value))} />
                                    <span>Voiceover allowed</span>
                                </label>
                                <label className="inline-flex items-center gap-2 text-sm">
                                    <Checkbox id="rule-reaction" checked={reactionAllowed} onCheckedChange={(value) => setReactionAllowed(Boolean(value))} />
                                    <span>Reaction overlay allowed</span>
                                </label>
                                <label className="inline-flex items-center gap-2 text-sm">
                                    <Checkbox id="rule-overlay" checked={overlayTextAllowed} onCheckedChange={(value) => setOverlayTextAllowed(Boolean(value))} />
                                    <span>Overlay text allowed</span>
                                </label>
                            </div>

                            <div className="space-y-2 border-t border-[#19B0DD]/10 pt-4">
                                <Label>Target Platforms</Label>
                                <div className="flex flex-wrap gap-3">
                                    {availablePlatforms.map((platform) => (
                                        <label key={platform.value} className="inline-flex items-center gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-2 text-sm">
                                            <input
                                                type="checkbox"
                                                checked={selectedPlatforms.includes(platform.value)}
                                                onChange={() => togglePlatform(platform.value)}
                                            />
                                            {platform.label}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/30 bg-[#0F1D4A]">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <Rocket className="h-5 w-5 text-[#19B0DD]" />
                                Finalize and Activate
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                                <div className="space-y-1">
                                    <p className="text-lg font-bold text-white">Campaign Budget: GH{String.fromCharCode(0x20b5)} {feeAmountGHS.toLocaleString()}</p>
                                    <p className="text-sm text-gray-400">
                                        {isAdminUser
                                            ? 'Admin campaigns activate instantly. Admin accounts are treated as paid.'
                                            : 'Activation follows successful payment confirmation.'}
                                    </p>
                                    {!isAdminUser ? (
                                        <>
                                            <div className="mt-3 flex items-center gap-3 text-sm">
                                                <label className="inline-flex items-center gap-1">
                                                    <input
                                                        type="radio"
                                                        name="provider"
                                                        checked={paymentProvider === 'STRIPE'}
                                                        onChange={() => setPaymentProvider('STRIPE')}
                                                        disabled
                                                    />
                                                    Stripe (unavailable for GHS)
                                                </label>
                                                <label className="inline-flex items-center gap-1">
                                                    <input
                                                        type="radio"
                                                        name="provider"
                                                        checked={paymentProvider === 'PAYSTACK'}
                                                        onChange={() => setPaymentProvider('PAYSTACK')}
                                                    />
                                                    Paystack
                                                </label>
                                            </div>
                                            <p className="text-xs text-gray-500">GHS campaigns currently checkout via Paystack.</p>
                                        </>
                                    ) : null}
                                </div>
                                <div className="flex gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="border-[#19B0DD]/30 text-[#19B0DD]"
                                        onClick={createCampaign}
                                        disabled={isCreating || isUploadingAssets}
                                    >
                                        {isUploadingAssets ? 'Uploading videos...' : isCreating ? 'Creating Draft...' : 'Save Draft'}
                                    </Button>
                                    <Button
                                        type="button"
                                        className="flex items-center gap-2 bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90"
                                        onClick={activateCampaign}
                                        disabled={!campaignId || isActivating}
                                    >
                                        <CreditCard className="h-4 w-4" /> {isActivating ? 'Activating...' : (isAdminUser ? 'Activate Campaign' : 'Pay and Activate')}
                                    </Button>
                                </div>
                            </div>

                            {message ? <p className="mt-4 text-sm text-emerald-400">{message}</p> : null}
                            {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}
                        </CardContent>
                    </Card>
                </form>
            </div>
        </DashboardLayout>
    );
}
