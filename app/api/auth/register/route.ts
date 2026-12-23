import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { hashPassword, signToken, AUTH_COOKIE, AUTH_MAX_AGE, authCookieOptions } from '@/lib/auth';
import { registerSchema } from '@/lib/validate';
import { isUniqueConstraintError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }
  const { username, password, nickname } = parsed.data;

  const existing = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (existing.length > 0) {
    return NextResponse.json({ error: '用户名已存在' }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  let created;
  try {
    [created] = await db
      .insert(users)
      .values({
        username,
        passwordHash,
        nickname: nickname ?? username,
        role: 'student',
        createdAt: new Date().toISOString(),
      })
      .returning();
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 409 });
    }
    throw err;
  }
  if (!created) {
    return NextResponse.json({ error: '注册失败' }, { status: 500 });
  }

  const token = await signToken(created.id);
  const res = NextResponse.json({
    user: { id: created.id, username: created.username, nickname: created.nickname, role: created.role },
    token,
  });
  res.cookies.set(AUTH_COOKIE, token, authCookieOptions(req, AUTH_MAX_AGE));
  return res;
}
