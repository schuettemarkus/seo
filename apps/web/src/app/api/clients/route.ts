import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { clients, users } from '@seo-platform/db';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const createClientSchema = z.object({
  name: z.string().min(1).max(255),
  domain: z.string().min(1).max(255),
  brandRegex: z.string().optional(),
});

export async function POST(request: Request) {
  const supabase = await createSupabaseServer();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.authId, authUser.id))
    .limit(1);

  if (userRows.length === 0) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const currentUser = userRows[0]!;

  if (currentUser.role === 'view_only') {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createClientSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const newClient = await db
    .insert(clients)
    .values({
      agencyId: currentUser.agencyId,
      name: parsed.data.name,
      domain: parsed.data.domain,
      brandRegex: parsed.data.brandRegex ?? null,
    })
    .returning();

  return NextResponse.json(newClient[0], { status: 201 });
}

export async function GET(request: Request) {
  const supabase = await createSupabaseServer();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.authId, authUser.id))
    .limit(1);

  if (userRows.length === 0) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const currentUser = userRows[0]!;

  const clientRows = await db
    .select()
    .from(clients)
    .where(eq(clients.agencyId, currentUser.agencyId))
    .orderBy(clients.name);

  return NextResponse.json(clientRows);
}
