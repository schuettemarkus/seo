import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { users, agencies, clients, superAdmins } from '@seo-platform/db';
import { eq } from 'drizzle-orm';
import { DashboardShell } from '@/components/layout/dashboard-shell';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServer();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    redirect('/auth/login');
  }

  // Fetch user record
  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.authId, authUser.id))
    .limit(1);

  if (userRows.length === 0) {
    redirect('/auth/login');
  }

  const currentUser = userRows[0]!;

  // Fetch agency
  const agencyRows = await db
    .select()
    .from(agencies)
    .where(eq(agencies.id, currentUser.agencyId))
    .limit(1);

  if (agencyRows.length === 0) {
    redirect('/auth/login');
  }

  const agency = agencyRows[0]!;

  // Fetch clients for this agency
  const clientRows = await db
    .select({
      id: clients.id,
      name: clients.name,
      domain: clients.domain,
    })
    .from(clients)
    .where(eq(clients.agencyId, agency.id))
    .orderBy(clients.name);

  // Check super-admin
  const superAdminRows = await db
    .select()
    .from(superAdmins)
    .where(eq(superAdmins.authId, authUser.id))
    .limit(1);

  const isSuperAdmin = superAdminRows.length > 0;

  return (
    <DashboardShell
      agencyName={agency.name}
      agencyBrandColor={agency.brandColor ?? undefined}
      clients={clientRows}
      initialClientId={clientRows[0]?.id ?? null}
      userName={currentUser.name ?? currentUser.email}
      userRole={currentUser.role}
      isSuperAdmin={isSuperAdmin}
    >
      {children}
    </DashboardShell>
  );
}
