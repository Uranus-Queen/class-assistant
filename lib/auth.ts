import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { webcrypto } from 'node:crypto';
import type { NextRequest } from 'next/server';

// C1（安全修复）：移除硬编码默认密钥。
// 生产环境必须配置 JWT_SECRET，否则签发/校验直接抛错，杜绝"任何人可伪造任意 userId token"。
// 开发环境(NODE_ENV !== 'production')若无配置，使用每次启动随机生成的临时密钥（不可跨重启复用，仅本地调试）。
let cachedSecret: Uint8Array | null = null;
function getSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  const raw = process.env.JWT_SECRET;
  if (!raw) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET 未配置：生产环境必须在环境变量中设置强随机密钥（openssl rand -base64 48）');
    }
    cachedSecret = new Uint8Array(webcrypto.getRandomValues(new Uint8Array(32)));
    return cachedSecret;
  }
  cachedSecret = new TextEncoder().encode(raw);
  return cachedSecret;
}
export const AUTH_COOKIE = 'token';
export const AUTH_MAX_AGE = 60 * 60 * 24 * 7; // 7 天

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}

export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function signToken(userId: number) {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<{ userId: number } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId === 'number') return { userId: payload.userId };
    return null;
  } catch {
    return null;
  }
}

export function getTokenFromReq(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (header?.toLowerCase().startsWith('bearer ')) {
    const bearer = header.slice(7).trim();
    if (bearer) return bearer;
  }
  return req.cookies.get(AUTH_COOKIE)?.value ?? null;
}

export async function getUserIdFromReq(req: NextRequest): Promise<number | null> {
  const token = getTokenFromReq(req);
  if (!token) return null;
  const v = await verifyToken(token);
  return v?.userId ?? null;
}

export function authCookieOptions(req: NextRequest, maxAge: number) {
  const forwarded = req.headers.get('x-forwarded-proto');
  const secure =
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.COOKIE_SECURE !== 'false' &&
      (req.nextUrl.protocol === 'https:' || forwarded === 'https'));
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    secure,
  };
}
