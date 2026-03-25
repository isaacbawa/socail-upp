"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Video } from 'lucide-react';

export default function SelectRolePage() {
    const router = useRouter();
    const [loadingRole, setLoadingRole] = React.useState<'OWNER' | 'DISTRIBUTOR' | null>(null);
    const [error, setError] = React.useState<string | null>(null);

    const chooseRole = async (role: 'OWNER' | 'DISTRIBUTOR') => {
        setLoadingRole(role);
        setError(null);

        try {
            const response = await fetch('/api/studio/role', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role }),
            });

            if (!response.ok) {
                const raw = await response.text();
                const data = raw.trim() ? JSON.parse(raw) as { error?: string } : {};
                setError(data.error ?? 'Unable to set account type.');
                return;
            }

            router.replace('/studio');
        } catch (selectionError) {
            setError(selectionError instanceof Error ? selectionError.message : 'Unexpected selection error.');
        } finally {
            setLoadingRole(null);
        }
    };

    return (
        <div className="min-h-screen bg-[#11141A] px-4 py-10 text-white sm:px-6">
            <div className="mx-auto max-w-4xl space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Choose Your Studio</h1>
                    <p className="mt-2 text-gray-400">Select the account type that matches how you operate on the platform.</p>
                </div>

                {error ? <p className="rounded-md border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p> : null}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card className="border-[#19B0DD]/20 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <Video className="h-5 w-5 text-[#19B0DD]" />
                                Distributor / Clipper Studio
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                For creators who join active campaigns, create clips, submit post URLs, and track performance.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button
                                onClick={() => chooseRole('DISTRIBUTOR')}
                                disabled={loadingRole !== null}
                                className="w-full bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90"
                            >
                                {loadingRole === 'DISTRIBUTOR' ? 'Setting up...' : 'Continue as Distributor'}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="border-[#19B0DD]/20 bg-[#0F1D4A]/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-white">
                                <Building2 className="h-5 w-5 text-[#19B0DD]" />
                                Creator / Brand Studio
                            </CardTitle>
                            <CardDescription className="text-gray-400">
                                For brands and larger creators who launch campaigns, define rules, and manage distribution outcomes.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button
                                onClick={() => chooseRole('OWNER')}
                                disabled={loadingRole !== null}
                                className="w-full bg-[#19B0DD] text-white hover:bg-[#19B0DD]/90"
                            >
                                {loadingRole === 'OWNER' ? 'Setting up...' : 'Continue as Creator / Brand'}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
