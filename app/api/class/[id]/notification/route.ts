import { NextResponse, type NextRequest } from 'next/server';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { notificationReads, notifications } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { createNotificationSchema } from '@/lib/validate';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const classId = parsePositiveInt(id);
  if (!classId) return NextResponse.json({ error: '参数错误' }, { status: 400 });
  if (!(await requireMember(userId, classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.classId, classId))
    .orderBy(desc(notifications.createdAt));

  const notifIds = rows.map((n) => n.id);
  const readSet = new Set<number>();
  if (notifIds.length) {
    const reads = await db
      .select({ notificationId: notificationReads.notificationId })
      .from(notificationReads)
      .where(
        and(
          eq(notificationReads.userId, userId),
          inArray(notificationReads.notificationId, notifIds),
        ),
      );
    for (const r of reads) readSet.add(r.notificationId);
  }

  return NextResponse.json({
    notifications: rows.map((n) => ({ ...n, is_read: readSet.has(n.id) })),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const classId = parsePositiveInt(id);
  if (!classId) return NextResponse.json({ error: '参数错误' }, { status: 400 });
  if (!(await isLeader(userId, classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = createNotificationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }

  const [created] = await db
    .insert(notifications)
    .values({
      classId,
      title: parsed.data.title,
      content: parsed.data.content ?? null,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return NextResponse.json({ notification: created }, { status: 201 });
}
