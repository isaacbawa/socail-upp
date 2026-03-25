"use client";

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CloudUpload, Coins, CreditCard, FolderPlus, HardDrive, Loader2, Rocket, ShieldCheck } from 'lucide-react';
import { ADD_ONS, DISTRIBUTOR_PAYOUT, PRICING_TIERS, calculateCampaignTotalGHS, type AddOnId, type PricingTierId } from '@/lib/pricing';

type Platform = 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE_SHORTS' | 'FACEBOOK';
type DriveFolder = { id: string; name: string; parentId: string | null; webViewLink: string | null };
type DriveConnectionState = {
    connected: boolean;
    accountEmail: string | null;
    folders: DriveFolder[];
    appFolder: DriveFolder | null;
    connectUrl: string;
};
type UploadedDriveAsset = {
    mediaRef: string;
    accessUrl: string;
    driveFileId: string;
    driveFolderId: string | null;
    name: string;
    size: number;
    type: string;
    webViewLink: string | null;
    webContentLink: string | null;
};

const availablePlatforms: { label: string; value: Platform }[] = [
    { label: 'TikTok', value: 'TIKTOK' },
    { label: 'Instagram', value: 'INSTAGRAM' },
    { label: 'YouTube Shorts', value: 'YOUTUBE_SHORTS' },
    { label: 'Facebook', value: 'FACEBOOK' },
];

const pricingTierOrder: PricingTierId[] = ['TIER_1', 'TIER_2', 'TIER_3'];
const addOnOrder: AddOnId[] = ['LIGHT_BOOST', 'MEDIUM_BOOST', 'AGGRESSIVE_BOOST'];

function formatBytes(value: number) {
    if (value < 1024) return `${value} B`;
    if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export default function NewCampaignPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [pricingTier, setPricingTier] = useState<PricingTierId>('TIER_1');
    const [selectedAddOns, setSelectedAddOns] = useState<AddOnId[]>([]);
    const [payoutRatePerThousandViews, setPayoutRatePerThousandViews] = useState<number>(DISTRIBUTOR_PAYOUT.DEFAULT_GHS_PER_1K_VIEWS);
    const [captionsAllowed, setCaptionsAllowed] = useState(true);
    const [voiceoverAllowed, setVoiceoverAllowed] = useState(false);
    const [overlayTextAllowed, setOverlayTextAllowed] = useState(true);
    const [reactionAllowed, setReactionAllowed] = useState(true);
    const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['TIKTOK', 'INSTAGRAM']);
    const [driveConnection, setDriveConnection] = useState<DriveConnectionState | null>(null);
    const [selectedFolderId, setSelectedFolderId] = useState('');
    const [newFolderName, setNewFolderName] = useState('');
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [uploadedAssets, setUploadedAssets] = useState<UploadedDriveAsset[]>([]);
    const [isLoadingDrive, setIsLoadingDrive] = useState(true);
    const [isCreatingFolder, setIsCreatingFolder] = useState(false);
    const [isUploadingAssets, setIsUploadingAssets] = useState(false);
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
    const feeAmountGHS = useMemo(() => calculateCampaignTotalGHS(pricingTier, selectedAddOns), [pricingTier, selectedAddOns]);
    const selectedFolder = useMemo(
        () => driveConnection?.folders.find((folder) => folder.id === selectedFolderId) ?? driveConnection?.appFolder ?? null,
        [driveConnection, selectedFolderId],
    );

    const loadDriveConnection = React.useCallback(async () => {
        setIsLoadingDrive(true);
        try {
            const response = await fetch('/api/google-drive/connection?returnTo=%2Fowner%2Fcampaigns%2Fnew', { cache: 'no-store' });
            const raw = await response.text();
            const body = raw.trim() ? JSON.parse(raw) as { data?: DriveConnectionState; error?: string } : {};
            if (!response.ok || !body.data) throw new Error(body.error ?? 'Failed to load Google Drive connection.');
            setDriveConnection(body.data);
            setSelectedFolderId((current) => current || body.data?.appFolder?.id || '');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load Google Drive connection.');
        } finally {
            setIsLoadingDrive(false);
        }
    }, []);

    React.useEffect(() => { void loadDriveConnection(); }, [loadDriveConnection]);

    React.useEffect(() => {
        const driveStatus = searchParams.get('drive');
        const driveMessage = searchParams.get('driveMessage');
        if (driveStatus === 'connected') {
            setMessage('Google Drive connected successfully.');
            setError(null);
            void loadDriveConnection();
        }
        if (driveStatus === 'error') {
            setError(driveMessage ?? 'Google Drive connection failed.');
        }
    }, [loadDriveConnection, searchParams]);

    React.useEffect(() => {
        const loadRole = async () => {
            const response = await fetch('/api/studio/role');
            if (!response.ok) return;
            const raw = await response.text();
            const body = raw.trim() ? JSON.parse(raw) as { data?: { role?: 'OWNER' | 'DISTRIBUTOR' | 'ADMIN' } } : {};
            setIsAdminUser(body.data?.role === 'ADMIN');
        };
        void loadRole();
    }, []);

    const togglePlatform = (platform: Platform) => {
        setSelectedPlatforms((current) => current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform]);
    };

    const toggleAddOn = (addOn: AddOnId) => {
        setSelectedAddOns((current) => current.includes(addOn) ? current.filter((item) => item !== addOn) : [...current, addOn]);
    };

    const createDriveFolder = async () => {
        setIsCreatingFolder(true);
        setError(null);
        try {
            const response = await fetch('/api/google-drive/folders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newFolderName.trim() || title.trim() || 'Campaign Assets', parentId: driveConnection?.appFolder?.id }),
            });
            const raw = await response.text();
            const body = raw.trim() ? JSON.parse(raw) as { data?: DriveFolder; error?: string } : {};
            if (!response.ok || !body.data) throw new Error(body.error ?? 'Failed to create folder.');
            setDriveConnection((current) => current ? {
                ...current,
                folders: [current.appFolder!, body.data!, ...current.folders.filter((folder) => folder.id !== current.appFolder?.id && folder.id !== body.data?.id)],
            } : current);
            setSelectedFolderId(body.data.id);
            setNewFolderName('');
            setUploadedAssets([]);
            setMessage(`Created Drive folder "${body.data.name}".`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to create folder.');
        } finally {
            setIsCreatingFolder(false);
        }
    };

    const uploadSelectedFiles = async () => {
        if (!driveConnection?.connected) throw new Error('Connect Google Drive before uploading clips.');
        if (selectedFiles.length === 0) throw new Error('Choose at least one clip file to upload.');
        setIsUploadingAssets(true);
        setError(null);
        try {
            const uploaded: UploadedDriveAsset[] = [];

            for (const file of selectedFiles) {
                const params = new URLSearchParams({
                    fileName: file.name,
                    contentType: file.type || 'application/octet-stream',
                });

                if (selectedFolder?.id) {
                    params.set('folderId', selectedFolder.id);
                }

                const response = await fetch(`/api/media/upload?${params.toString()}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': file.type || 'application/octet-stream',
                        'X-Upload-Mode': 'raw',
                    },
                    body: file,
                });

                const raw = await response.text();
                const body = raw.trim()
                    ? JSON.parse(raw) as { data?: { uploaded?: UploadedDriveAsset[] }; error?: string }
                    : {};

                const singleUploaded = body.data?.uploaded ?? [];
                if (!response.ok || singleUploaded.length === 0) {
                    throw new Error(body.error ?? `Failed to upload ${file.name}.`);
                }

                uploaded.push(...singleUploaded);
            }

            setUploadedAssets(uploaded);
            setMessage(`Uploaded ${uploaded.length} clip${uploaded.length === 1 ? '' : 's'} to Google Drive.`);
            return uploaded;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to upload files to Google Drive.';
            setError(message);
            return [] as UploadedDriveAsset[];
        } finally {
            setIsUploadingAssets(false);
        }
    };

    const ensureUploadedAssets = async () => uploadedAssets.length > 0 ? uploadedAssets : uploadSelectedFiles();

    const createCampaign = async () => {
        if (!driveConnection?.connected) return setError('Connect Google Drive before creating this campaign.');
        if (selectedPlatforms.length === 0) return setError('Select at least one platform.');
        if (payoutRatePerThousandViews < DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS) {
            return setError(`Payout rate must be at least GH${String.fromCharCode(0x20b5)}${DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS} per 1,000 views.`);
        }
        setIsCreating(true);
        setError(null);
        try {
            const assets = await ensureUploadedAssets();
            if (assets.length === 0) {
                throw new Error('Upload at least one clip before creating a campaign.');
            }
            const response = await fetch('/api/campaigns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ownerId: 'owner_authed',
                    title,
                    description,
                    contentInputType: 'UPLOAD',
                    contentUrl: assets[0]?.mediaRef,
                    contentAssets: assets.map((asset) => ({
                        mediaRef: asset.mediaRef,
                        driveFileId: asset.driveFileId,
                        driveFolderId: asset.driveFolderId,
                        name: asset.name,
                        type: asset.type,
                        size: asset.size,
                        webViewLink: asset.webViewLink,
                        webContentLink: asset.webContentLink,
                    })),
                    storageFolderId: selectedFolder?.id,
                    storageFolderName: selectedFolder?.name,
                    rules: { clipOnly: true, captionsAllowed, voiceoverAllowed, overlayTextAllowed, reactionAllowed, allowedPlatforms: selectedPlatforms },
                    maxDistributors,
                    durationDays,
                    feeAmount: feeAmountGHS,
                    currency: 'GHS',
                    pricingTier,
                    selectedAddOns,
                    payoutRatePerThousandViews,
                }),
            });
            const raw = await response.text();
            const body = raw.trim() ? JSON.parse(raw) as { data?: { id: string }; error?: string } : {};
            if (!response.ok || !body.data) throw new Error(body.error ?? 'Failed to create campaign.');
            setCampaignId(body.data.id);
            setMessage(isAdminUser ? 'Campaign created with Google Drive assets. Activate when ready.' : 'Campaign created with Google Drive assets. Continue with payment to activate.');
            if (isAdminUser) {
                router.push(`/studio/creator?campaign=${body.data.id}&status=draft-created`);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unexpected campaign creation error.');
        } finally {
            setIsCreating(false);
        }
    };

    const activateCampaign = async () => {
        if (!campaignId) return;
        setIsActivating(true);
        try {
            const response = await fetch('/api/payments/initialize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ campaignId, provider: paymentProvider }),
            });
            const raw = await response.text();
            const body = raw.trim() ? JSON.parse(raw) as { error?: string; data?: { checkoutUrl?: string | null; activated?: boolean } } : {};
            if (!response.ok) throw new Error(body.error ?? 'Activation failed.');
            if (body.data?.activated) {
                setMessage('Campaign activated successfully. Redirecting to Studio...');
                router.push(`/studio/creator?campaign=${campaignId}&status=activated`);
                return;
            }
            if (!body.data?.checkoutUrl) throw new Error('Payment initialization returned no checkout URL.');
            window.location.href = body.data.checkoutUrl;
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unexpected activation error.');
        } finally {
            setIsActivating(false);
        }
    };

    return (
        <DashboardLayout roleOverride="OWNER">
            <div className="mx-auto max-w-5xl space-y-8">
                <div>
                    <h1 className="mb-2 text-3xl font-bold text-white">Create Distribution Campaign</h1>
                    <p className="text-gray-400">Connect Google Drive, upload campaign clips inside the app, and keep those files retrievable for distributors without sending them away from the platform.</p>
                </div>
                <form className="space-y-8" onSubmit={(event) => event.preventDefault()}>
                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white"><HardDrive className="h-5 w-5 text-[#19B0DD]" /> Google Drive Campaign Storage</CardTitle>
                            <CardDescription className="text-gray-400">Files land in the owner&apos;s own Drive while SocialUpp keeps the retrieval experience inside the app.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {isLoadingDrive ? <div className="flex items-center gap-2 text-sm text-gray-300"><Loader2 className="h-4 w-4 animate-spin text-[#19B0DD]" /> Checking Google Drive connection...</div> : null}
                            {!isLoadingDrive && !driveConnection?.connected ? <a href={driveConnection?.connectUrl ?? '/api/google-drive/oauth/start?returnTo=%2Fowner%2Fcampaigns%2Fnew'}><Button type="button" className="bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90">Connect Google Drive</Button></a> : null}
                            {driveConnection?.connected ? (
                                <>
                                    <div className="rounded-xl border border-[#19B0DD]/20 bg-[#11141A]/70 p-4 text-sm text-gray-300">Connected as {driveConnection.accountEmail ?? 'Google Drive account linked'}. Uploaded files remain private in Drive and are streamed back through authenticated app URLs.</div>
                                    <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                                        <div className="space-y-2">
                                            <Label>Destination folder</Label>
                                            <select className="h-10 w-full rounded-md border border-[#19B0DD]/20 bg-[#11141A] px-3 text-sm text-white" value={selectedFolderId} onChange={(event) => { setSelectedFolderId(event.target.value); setUploadedAssets([]); }}>
                                                {driveConnection.folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>New folder</Label>
                                            <div className="flex gap-2">
                                                <Input value={newFolderName} onChange={(event) => setNewFolderName(event.target.value)} placeholder={title ? `${title} Assets` : 'Campaign Assets'} className="border-[#19B0DD]/20 bg-[#11141A]" />
                                                <Button type="button" variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]" onClick={() => void createDriveFolder()} disabled={isCreatingFolder}>
                                                    {isCreatingFolder ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderPlus className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-3 rounded-xl border border-[#19B0DD]/20 bg-[#11141A]/60 p-4">
                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <p className="text-sm font-semibold text-white">Upload clip files</p>
                                                <p className="text-sm text-gray-400">Choose the clips distributors will open and download later.</p>
                                            </div>
                                            <Button type="button" className="bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90" onClick={() => void uploadSelectedFiles()} disabled={isUploadingAssets || selectedFiles.length === 0}>
                                                {isUploadingAssets ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</> : <><CloudUpload className="mr-2 h-4 w-4" /> Upload selected clips</>}
                                            </Button>
                                        </div>
                                        <Input type="file" multiple accept="video/mp4,video/webm,video/quicktime,video/x-matroska" className="border-[#19B0DD]/20 bg-[#11141A]" onChange={(event) => { setSelectedFiles(Array.from(event.target.files ?? [])); setUploadedAssets([]); }} />
                                        {selectedFiles.map((file) => <div key={`${file.name}-${file.size}`} className="flex items-center justify-between rounded-lg border border-[#19B0DD]/10 bg-[#0E1320] px-3 py-2 text-sm"><span className="text-white">{file.name}</span><span className="text-gray-400">{formatBytes(file.size)}</span></div>)}
                                        {uploadedAssets.map((asset) => <div key={asset.driveFileId} className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-3 text-sm"><p className="font-medium text-white">{asset.name}</p><p className="mt-1 break-all text-xs text-gray-400">{asset.mediaRef}</p></div>)}
                                    </div>
                                </>
                            ) : null}
                            <div className="space-y-2">
                                <Label htmlFor="title">Campaign Title</Label>
                                <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Product Launch Wave" className="border-[#19B0DD]/20 bg-[#11141A]" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="description">Brief Description for Distributors</Label>
                                <Textarea id="description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what distributors should emphasize." className="h-32 border-[#19B0DD]/20 bg-[#11141A]" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white"><Coins className="h-5 w-5 text-[#19B0DD]" /> Pricing and Incentives</CardTitle>
                            <CardDescription className="text-gray-400">Campaign fee is auto-calculated from the selected pricing tier and add-ons.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-3">
                                {pricingTierOrder.map((tierId) => {
                                    const tier = PRICING_TIERS[tierId];
                                    const selected = pricingTier === tierId;
                                    return <button type="button" key={tier.id} onClick={() => setPricingTier(tierId)} className={`rounded-lg border p-4 text-left transition ${selected ? 'border-[#19B0DD] bg-[#19B0DD]/10' : 'border-[#19B0DD]/20 bg-[#11141A]/60 hover:border-[#19B0DD]/50'}`}><p className="text-sm font-semibold text-white">{tier.name}</p><p className="mt-1 text-lg font-bold text-[#8EE9FF]">GH{String.fromCharCode(0x20b5)}{tier.priceGHS}</p><p className="mt-2 text-xs text-gray-400">Up to {tier.maxCreators} creators • {tier.durationDays} days</p></button>;
                                })}
                            </div>
                            <div className="grid gap-3 md:grid-cols-3">
                                {addOnOrder.map((addOnId) => {
                                    const addOn = ADD_ONS[addOnId];
                                    const checked = selectedAddOns.includes(addOnId);
                                    return <label key={addOn.id} className="inline-flex cursor-pointer items-start gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-3 text-sm"><Checkbox checked={checked} onCheckedChange={() => toggleAddOn(addOnId)} /><span><span className="block font-medium text-white">{addOn.name} (GH{String.fromCharCode(0x20b5)}{addOn.priceGHS})</span><span className="block text-xs text-gray-400">{addOn.description}</span></span></label>;
                                })}
                            </div>
                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="space-y-2"><Label>Max creators</Label><Input value={maxDistributors} readOnly className="border-[#19B0DD]/20 bg-[#11141A]" /></div>
                                <div className="space-y-2"><Label>Duration days</Label><Input value={durationDays} readOnly className="border-[#19B0DD]/20 bg-[#11141A]" /></div>
                                <div className="space-y-2"><Label>Total Campaign Fee</Label><Input value={`GH${String.fromCharCode(0x20b5)}${feeAmountGHS.toLocaleString()}`} readOnly className="border-[#19B0DD]/20 bg-[#11141A] text-[#8EE9FF]" /></div>
                            </div>
                            <div className="space-y-2 rounded-md border border-[#19B0DD]/20 bg-[#11141A]/60 p-4">
                                <Label htmlFor="payout-rate">Distributor payout rate (GH{String.fromCharCode(0x20b5)} per 1,000 views)</Label>
                                <Input id="payout-rate" type="number" min={DISTRIBUTOR_PAYOUT.MIN_GHS_PER_1K_VIEWS} value={payoutRatePerThousandViews} onChange={(event) => setPayoutRatePerThousandViews(Number(event.target.value))} className="border-[#19B0DD]/20 bg-[#11141A]" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/10 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white"><ShieldCheck className="h-5 w-5 text-[#19B0DD]" /> Usage Rules and Platforms</CardTitle>
                            <CardDescription className="text-gray-400">Define edit permissions and publishing channels.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <label className="inline-flex items-center gap-2 text-sm"><Checkbox checked={captionsAllowed} onCheckedChange={(value) => setCaptionsAllowed(Boolean(value))} /><span>Custom captions allowed</span></label>
                                <label className="inline-flex items-center gap-2 text-sm"><Checkbox checked={voiceoverAllowed} onCheckedChange={(value) => setVoiceoverAllowed(Boolean(value))} /><span>Voiceover allowed</span></label>
                                <label className="inline-flex items-center gap-2 text-sm"><Checkbox checked={reactionAllowed} onCheckedChange={(value) => setReactionAllowed(Boolean(value))} /><span>Reaction overlay allowed</span></label>
                                <label className="inline-flex items-center gap-2 text-sm"><Checkbox checked={overlayTextAllowed} onCheckedChange={(value) => setOverlayTextAllowed(Boolean(value))} /><span>Overlay text allowed</span></label>
                            </div>
                            <div className="space-y-2 border-t border-[#19B0DD]/10 pt-4">
                                <Label>Target Platforms</Label>
                                <div className="flex flex-wrap gap-3">{availablePlatforms.map((platform) => <label key={platform.value} className="inline-flex items-center gap-2 rounded-md border border-[#19B0DD]/20 px-3 py-2 text-sm"><input type="checkbox" checked={selectedPlatforms.includes(platform.value)} onChange={() => togglePlatform(platform.value)} />{platform.label}</label>)}</div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/30 bg-[#0F1D4A]">
                        <CardHeader><CardTitle className="flex items-center gap-2 text-white"><Rocket className="h-5 w-5 text-[#19B0DD]" /> Finalize and Activate</CardTitle></CardHeader>
                        <CardContent>
                            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                                <div className="space-y-1">
                                    <p className="text-lg font-bold text-white">Campaign Budget: GH{String.fromCharCode(0x20b5)} {feeAmountGHS.toLocaleString()}</p>
                                    <p className="text-sm text-gray-400">{isAdminUser ? 'Admin campaigns activate instantly.' : 'Activation follows successful payment confirmation.'}</p>
                                    {!isAdminUser ? <div className="mt-3 flex items-center gap-3 text-sm"><label className="inline-flex items-center gap-1"><input type="radio" name="provider" checked={paymentProvider === 'STRIPE'} onChange={() => setPaymentProvider('STRIPE')} disabled />Stripe (unavailable for GHS)</label><label className="inline-flex items-center gap-1"><input type="radio" name="provider" checked={paymentProvider === 'PAYSTACK'} onChange={() => setPaymentProvider('PAYSTACK')} />Paystack</label></div> : null}
                                </div>
                                <div className="flex gap-3">
                                    <Button type="button" variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD]" onClick={() => void createCampaign()} disabled={isCreating || isUploadingAssets}>{isCreating ? 'Saving Draft...' : 'Save Draft'}</Button>
                                    <Button type="button" className="flex items-center gap-2 bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90" onClick={() => void activateCampaign()} disabled={!campaignId || isActivating}><CreditCard className="h-4 w-4" />{isActivating ? 'Activating...' : (isAdminUser ? 'Activate Campaign' : 'Pay and Activate')}</Button>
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
