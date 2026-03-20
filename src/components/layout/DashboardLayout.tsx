"use client";

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Compass,
  LayoutDashboard,
  PlusCircle,
  ListVideo,
  Clapperboard,
  BadgeDollarSign,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type UserRole = 'OWNER' | 'DISTRIBUTOR' | 'ADMIN';

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { title: 'Studio Home', href: '/studio', icon: LayoutDashboard, roles: ['OWNER', 'DISTRIBUTOR', 'ADMIN'] },
  { title: 'Creator Studio', href: '/studio/creator', icon: Compass, roles: ['OWNER', 'ADMIN'] },
  { title: 'Distributor Studio', href: '/studio/distributor', icon: Clapperboard, roles: ['DISTRIBUTOR', 'ADMIN'] },
  { title: 'Pricing', href: '/pricing', icon: BadgeDollarSign, roles: ['OWNER', 'DISTRIBUTOR', 'ADMIN'] },
  { title: 'Create Campaign', href: '/owner/campaigns/new', icon: PlusCircle, roles: ['OWNER', 'ADMIN'] },
  { title: 'Campaign Feed', href: '/distributor/feed', icon: ListVideo, roles: ['OWNER', 'DISTRIBUTOR', 'ADMIN'] },
];

function inferRoleFromPath(pathname: string): UserRole {
  if (pathname.startsWith('/owner') || pathname.startsWith('/studio/creator')) return 'OWNER';
  if (pathname.startsWith('/distributor') || pathname.startsWith('/editor') || pathname.startsWith('/studio/distributor')) return 'DISTRIBUTOR';
  return 'ADMIN';
}

export function DashboardLayout({
  children,
  roleOverride,
}: {
  children: React.ReactNode;
  roleOverride?: UserRole;
}) {
  const pathname = usePathname();
  const role = useMemo<UserRole>(() => {
    if (roleOverride) return roleOverride;
    return inferRoleFromPath(pathname);
  }, [pathname, roleOverride]);

  const filteredNav = navItems.filter((item) => item.roles.includes(role));

  return (
    <div className="flex min-h-screen bg-[#11141A]">
      <aside className="hidden lg:block lg:w-64 bg-[#0F1D4A] border-r border-[#19B0DD]/10">
        <div className="flex flex-col h-full">
          <div className="p-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#19B0DD] flex items-center justify-center font-bold text-white">CS</div>
              <span className="text-xl font-bold tracking-tight text-white">ClipStream Pro</span>
            </Link>
          </div>

          <div className="px-4 mb-4">
            <p className="rounded-md bg-[#11141A]/40 px-3 py-2 text-xs font-semibold uppercase tracking-widest text-[#19B0DD]">
              {role} Console
            </p>
          </div>

          <nav className="flex-1 px-4 space-y-1">
            {filteredNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  pathname === item.href
                    ? "bg-[#19B0DD]/10 text-[#19B0DD]"
                    : "text-gray-400 hover:bg-[#19B0DD]/5 hover:text-white"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.title}
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-[#19B0DD]/10 bg-[#11141A]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="text-sm font-semibold uppercase tracking-widest text-gray-400">
            {role === 'OWNER' ? 'Creator Studio' : role === 'DISTRIBUTOR' ? 'Distributor Studio' : 'Operations'}
          </div>
          <div className="text-xs text-[#19B0DD]">Lifecycle: Content - Clip - Distribution - Tracking - Payment</div>
        </header>

        <nav className="lg:hidden border-b border-[#19B0DD]/10 bg-[#0F1D4A]/40 px-4 py-3">
          <div className="flex flex-wrap gap-2">
            {filteredNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium',
                  pathname === item.href
                    ? 'bg-[#19B0DD]/15 text-[#19B0DD]'
                    : 'text-gray-300 hover:bg-[#19B0DD]/5',
                )}
              >
                {item.title}
              </Link>
            ))}
          </div>
        </nav>

        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}