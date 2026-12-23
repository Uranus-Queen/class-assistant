import { NextResponse, type NextRequest } from 'next/server';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { homework, submissions, users } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader } from '@/lib/rbac';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const homeworkId = parsePositiveInt(id);
  if (!homeworkId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [hw] = await db.select().from(homework).where(eq(homework.id, homeworkId)).limit(1);
  if (!hw) return NextResponse.json({ error: '作业不存在' }, { status: 404 });
  if (!(await isLeader(userId, hw.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const rows = await db
    .select({ submission: submissions, nickname: users.nickname, avatar: users.avatar })
    .from(submissions)
    .innerJoin(users, eq(submissions.userId, users.id))
    .where(eq(submissions.homeworkId, homeworkId))
    .orderBy(asc(submissions.userId), desc(submissions.version));

  return NextResponse.json({
    submissions: rows.map((r) => ({ ...r.submission, nickname: r.nickname, avatar: r.avatar })),
  });
}
