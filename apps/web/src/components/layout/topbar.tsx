'use client';

import { Search, Bell, User, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@seo-platform/ui';

interface TopbarProps {
  userName: string;
  userRole: string;
  isSuperAdmin?: boolean;
  budgetUsedPercent?: number;
}

export function Topbar({
  userName,
  userRole,
  isSuperAdmin,
  budgetUsedPercent,
}: TopbarProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-6">
      {/* Search */}
      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search clients, pages, queries..."
            className="h-9 w-80 rounded-md border border-input bg-background pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
            /
          </kbd>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* API cost badge — visible to owners and super admins */}
        {(userRole === 'owner' || isSuperAdmin) && budgetUsedPercent !== undefined && (
          <Link
            href={isSuperAdmin ? '/admin/budget' : '/settings/billing'}
            className="flex items-center gap-1.5"
          >
            <Badge
              variant={budgetUsedPercent > 80 ? 'destructive' : 'secondary'}
              className="font-mono-data"
            >
              <DollarSign className="h-3 w-3" />
              {budgetUsedPercent.toFixed(0)}% API
            </Badge>
          </Link>
        )}

        {/* Notifications */}
        <button className="relative rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
          <Bell className="h-4 w-4" />
        </button>

        {/* User menu */}
        <button className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
            <User className="h-3.5 w-3.5" />
          </div>
          <span className="hidden md:inline">{userName}</span>
        </button>
      </div>
    </header>
  );
}
