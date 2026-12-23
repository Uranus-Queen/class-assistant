import { NextResponse, type NextRequest } from 'next/server';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { homework, submissions } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { createHomeworkSchema } from '@/lib/validate';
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
    .from(homework)
    .where(eq(homework.classId, classId))
    .orderBy(desc(homework.createdAt));

  const hwIds = rows.map((h) => h.id);
  const countMap = new Map<number, number>();
  if (hwIds.length) {
    const counts = await db
      .select({
        homeworkId: submissions.homeworkId,
        c: sql<number>`count(distinct ${submissions.userId})`,
      })
      .from(submissions)
      .where(inArray(submissions.homeworkId, hwIds))
      .groupBy(submissions.homeworkId);
    for (const x of counts) countMap.set(x.homeworkId, Number(x.c));
  }

  return NextResponse.json({
    homeworks: rows.map((h) => ({
      ...h,
      submission_count: countMap.get(h.id) ?? 0,
    })),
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
  const parsed = createHomeworkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }
  if (parsed.data.naming_rule) {
    try {
      new RegExp(parsed.data.naming_rule);
    } catch {
      return NextResponse.json({ error: '命名规则不是合法正则' }, { status: 400 });
    }
  }

  const [created] = await db
    .insert(homework)
    .values({
      classId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      namingRule: parsed.data.naming_rule ?? null,
      allowedExts: parsed.data.allowed_exts ?? null,
      deadline: parsed.data.deadline ?? null,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return NextResponse.json({ homework: created }, { status: 201 });
}
