import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { invitations, users } from '@seo-platform/db';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import { z } from 'zod';

const createInviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'strategist', 'view_only']),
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

  // Only owner and admin can invite
  if (currentUser.role !== 'owner' && currentUser.role !== 'admin') {
    return NextResponse.json(
      { error: 'Only owners and admins can send invitations' },
      { status: 403 },
    );
  }

  const body = await request.json();
  const parsed = createInviteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid input', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await db.insert(invitations).values({
    agencyId: currentUser.agencyId,
    email: parsed.data.email,
    role: parsed.data.role,
    invitedBy: currentUser.id,
    token,
    expiresAt,
  });

  const origin = request.headers.get('origin') ?? '';
  const inviteUrl = `${origin}/auth/invite?token=${token}`;

  return NextResponse.json({ inviteUrl }, { status: 201 });
}
