'use client';

import { useState } from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

interface DashboardShellProps {
  children: React.ReactNode;
  agencyName: string;
  agencyBrandColor?: string;
  clients: Array<{ id: string; name: string; domain: string }>;
  initialClientId: string | null;
  userName: string;
  userRole: string;
  isSuperAdmin?: boolean;
}

export function DashboardShell({
  children,
  agencyName,
  agencyBrandColor,
  clients,
  initialClientId,
  userName,
  userRole,
  isSuperAdmin,
}: DashboardShellProps) {
  const [activeClientId, setActiveClientId] = useState(
    initialClientId ?? clients[0]?.id ?? null,
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        agencyName={agencyName}
        agencyBrandColor={agencyBrandColor}
        clients={clients}
        activeClientId={activeClientId}
        onClientChange={setActiveClientId}
        userRole={userRole}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar
          userName={userName}
          userRole={userRole}
          isSuperAdmin={isSuperAdmin}
        />
        <main className="flex-1 overflow-y-auto bg-background p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
