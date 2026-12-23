import { NextResponse, type NextRequest } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { classes, classMembers } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const classId = parsePositiveInt(id);
  if (!classId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [cls] = await db.select().from(classes).where(eq(classes.id, classId)).limit(1);
  if (!cls) return NextResponse.json({ error: '班级不存在' }, { status: 404 });
  if (!(await requireMember(userId, classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const [countRow] = await db
    .select({ count: sql<number>`count(*)` })
    .from(classMembers)
    .where(eq(classMembers.classId, classId));
  const [myMember] = await db
    .select()
    .from(classMembers)
    .where(and(eq(classMembers.classId, classId), eq(classMembers.userId, userId)))
    .limit(1);

  return NextResponse.json({
    class: cls,
    member_count: Number(countRow?.count ?? 0),
    my_role: myMember?.role ?? null,
  });
}
