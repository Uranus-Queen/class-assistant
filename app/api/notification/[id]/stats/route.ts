import { NextResponse, type NextRequest } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { classMembers, notificationReads, notifications } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

// F4（功能补全）：通知已读统计（仅班级管理员可看）。返回该通知已读数与班级总人数。
export async function GET(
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
  if (!(await isLeader(userId, n.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const [totalRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(classMembers)
    .where(eq(classMembers.classId, n.classId));

  const [readRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notificationReads)
    .where(eq(notificationReads.notificationId, notificationId));

  return NextResponse.json({
    notification_id: notificationId,
    read_count: Number(readRow?.count ?? 0),
    total_members: Number(totalRow?.count ?? 0),
  });
}
