"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Users, 
  Clapperboard, 
  BarChart3, 
  Wallet, 
  Settings,
  Menu,
  X,
  UserCircle,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles: ('OWNER' | 'DISTRIBUTOR')[];
}

const navItems: NavItem[] = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['OWNER', 'DISTRIBUTOR'] },
  { title: 'Create Campaign', href: '/owner/campaigns/new', icon: PlusCircle, roles: ['OWNER'] },
  { title: 'My Campaigns', href: '/owner/campaigns', icon: Users, roles: ['OWNER'] },
  { title: 'Find Campaigns', href: '/distributor/feed', icon: Clapperboard, roles: ['DISTRIBUTOR'] },
  { title: 'My Clips', href: '/distributor/clips', icon: BarChart3, roles: ['DISTRIBUTOR'] },
  { title: 'Earnings', href: '/wallet', icon: Wallet, roles: ['OWNER', 'DISTRIBUTOR'] },
  { title: 'Settings', href: '/settings', icon: Settings, roles: ['OWNER', 'DISTRIBUTOR'] },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [role, setRole] = useState<'OWNER' | 'DISTRIBUTOR'>('OWNER');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const filteredNav = navItems.filter(item => item.roles.includes(role));

  return (
    <div className="flex min-h-screen bg-[#11141A]">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-[#0F1D4A] transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          !isSidebarOpen && "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          <div className="p-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#19B0DD] flex items-center justify-center font-bold text-white">CS</div>
              <span className="text-xl font-bold tracking-tight text-white">ClipStream Pro</span>
            </Link>
          </div>

          <div className="px-4 py-2 mb-6">
            <div className="bg-[#11141A]/50 p-1 rounded-lg flex gap-1">
              <button 
                onClick={() => setRole('OWNER')}
                className={cn(
                  "flex-1 py-1.5 text-xs font-medium rounded-md transition-all",
                  role === 'OWNER' ? "bg-[#19B0DD] text-white shadow-sm" : "text-gray-400 hover:text-white"
                )}
              >
                Owner
              </button>
              <button 
                onClick={() => setRole('DISTRIBUTOR')}
                className={cn(
                  "flex-1 py-1.5 text-xs font-medium rounded-md transition-all",
                  role === 'DISTRIBUTOR' ? "bg-[#19B0DD] text-white shadow-sm" : "text-gray-400 hover:text-white"
                )}
              >
                Distributor
              </button>
            </div>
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

          <div className="p-4 mt-auto">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#11141A]/40 border border-[#19B0DD]/10">
              <Avatar className="w-9 h-9 border-2 border-[#19B0DD]/20">
                <AvatarImage src="https://picsum.photos/seed/user123/100/100" />
                <AvatarFallback>JD</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate text-white">Alex Rivera</p>
                <p className="text-xs text-gray-400 truncate uppercase tracking-wider font-bold">{role}</p>
              </div>
              <Button variant="ghost" size="icon" className="text-gray-400 hover:text-red-400">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-[#19B0DD]/10 bg-[#11141A]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 text-gray-400"
          >
            {isSidebarOpen ? <X /> : <Menu />}
          </button>
          
          <div className="flex items-center gap-4 ml-auto">
            <Badge variant="outline" className="border-[#19B0DD]/30 text-[#19B0DD] bg-[#19B0DD]/5">
              Live Network: 1.2k Active
            </Badge>
            <Button size="sm" className="bg-[#19B0DD] hover:bg-[#19B0DD]/90 text-white">
              Support
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}