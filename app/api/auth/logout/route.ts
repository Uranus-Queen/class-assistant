import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE, authCookieOptions } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, '', authCookieOptions(req, 0));
  return res;
}
