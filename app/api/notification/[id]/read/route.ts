import { NextResponse, type NextRequest } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { notificationReads, notifications } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { isUniqueConstraintError, parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const notificationId = parsePositiveInt(id);
  if (!notificationId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [n] = await db.select().from(notifications).where(eq(notifications.id, notificationId)).limit(1);
  if (!n) return NextResponse.json({ error: '通知不存在' }, { status: 404 });
  if (!(await requireMember(userId, n.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const [existing] = await db
    .select()
    .from(notificationReads)
    .where(and(eq(notificationReads.notificationId, notificationId), eq(notificationReads.userId, userId)))
    .limit(1);
  if (existing) return NextResponse.json({ ok: true });

  try {
    await db.insert(notificationReads).values({
      notificationId,
      userId,
      readAt: new Date().toISOString(),
    });
  } catch (err) {
    if (!isUniqueConstraintError(err)) throw err;
  }

  return NextResponse.json({ ok: true });
}
