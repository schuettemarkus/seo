'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@seo-platform/ui';
import {
  LayoutDashboard,
  Search,
  Lightbulb,
  Bot,
  ListChecks,
  FileText,
  Settings,
  Sparkles,
  ChevronDown,
} from 'lucide-react';

interface SidebarProps {
  agencyName: string;
  agencyBrandColor?: string;
  clients: Array<{ id: string; name: string; domain: string }>;
  activeClientId: string | null;
  onClientChange: (clientId: string) => void;
  userRole: string;
}

const navItems = [
  { label: 'Performance', href: '/performance', icon: LayoutDashboard },
  { label: 'Opportunities', href: '/opportunities', icon: Search },
  { label: 'AI Visibility', href: '/ai-visibility', icon: Sparkles },
  { label: 'Action Center', href: '/actions', icon: ListChecks },
  { label: 'Reports', href: '/reports', icon: FileText },
  { label: 'Settings', href: '/settings', icon: Settings },
];

const agencyNavItems = [
  { label: 'AI Pulse', href: '/pulse', icon: Lightbulb },
];

export function Sidebar({
  agencyName,
  clients,
  activeClientId,
  onClientChange,
  userRole,
}: SidebarProps) {
  const pathname = usePathname();
  const activeClient = clients.find((c) => c.id === activeClientId);

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-card">
      {/* Agency header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-accent-foreground text-sm font-bold">
          {agencyName.charAt(0)}
        </div>
        <span className="font-semibold text-sm truncate">{agencyName}</span>
      </div>

      {/* Client switcher */}
      <div className="border-b border-border px-3 py-3">
        <label className="text-xs font-medium text-muted-foreground mb-1 block">
          Client
        </label>
        <div className="relative">
          <select
            value={activeClientId ?? ''}
            onChange={(e) => onClientChange(e.target.value)}
            className="w-full appearance-none rounded-md border border-input bg-background px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
        {activeClient && (
          <p className="mt-1 text-xs text-muted-foreground truncate">
            {activeClient.domain}
          </p>
        )}
      </div>

      {/* Client navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        <p className="mb-2 px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Client
        </p>
        <ul className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = pathname.includes(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={`/clients/${activeClientId}${item.href}`}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150',
                    isActive
                      ? 'bg-accent/10 text-accent font-medium'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Agency-level nav */}
        {(userRole === 'owner' || userRole === 'admin') && (
          <>
            <p className="mb-2 mt-6 px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Agency
            </p>
            <ul className="space-y-0.5">
              {agencyNavItems.map((item) => {
                const isActive = pathname.includes(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150',
                        isActive
                          ? 'bg-accent/10 text-accent font-medium'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </nav>

      {/* Bot indicator */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Bot className="h-3.5 w-3.5" />
          <span>AI-powered insights</span>
        </div>
      </div>
    </aside>
  );
}
