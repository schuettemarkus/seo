import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { invitations } from '@seo-platform/db';
import { eq, and, isNull } from 'drizzle-orm';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(invitations)
    .where(and(eq(invitations.token, token), isNull(invitations.acceptedAt)))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json(
      { error: 'Invalid or expired invitation' },
      { status: 404 },
    );
  }

  const invite = rows[0]!;
  if (new Date() > invite.expiresAt) {
    return NextResponse.json(
      { error: 'This invitation has expired' },
      { status: 410 },
    );
  }

  return NextResponse.json({ email: invite.email, role: invite.role });
}

export async function POST(request: Request) {
  const { token } = await request.json();

  if (!token) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(invitations)
    .where(and(eq(invitations.token, token), isNull(invitations.acceptedAt)))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json(
      { error: 'Invalid or expired invitation' },
      { status: 404 },
    );
  }

  const invite = rows[0]!;
  await db
    .update(invitations)
    .set({ acceptedAt: new Date() })
    .where(eq(invitations.id, invite.id));

  return NextResponse.json({ success: true });
}
