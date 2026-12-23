import { NextResponse, type NextRequest } from 'next/server';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
// groupBy 为查询构造器方法（.groupBy()），无需从 drizzle-orm 顶层导入
import { db } from '@/db';
import { voteRecords, votes } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { createVoteSchema } from '@/lib/validate';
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
    .from(votes)
    .where(eq(votes.classId, classId))
    .orderBy(desc(votes.createdAt));

  const voteIds = rows.map((v) => v.id);
  const countMap = new Map<number, number>();
  const myMap = new Map<number, number[]>();
  if (voteIds.length) {
    const counts = await db
      .select({
        voteId: voteRecords.voteId,
        c: sql<number>`count(*)`,
      })
      .from(voteRecords)
      .where(inArray(voteRecords.voteId, voteIds))
      .groupBy(voteRecords.voteId);
    for (const x of counts) countMap.set(x.voteId, Number(x.c));

    const mine = await db
      .select({
        voteId: voteRecords.voteId,
        optionIndexes: voteRecords.optionIndexes,
      })
      .from(voteRecords)
      .where(and(eq(voteRecords.userId, userId), inArray(voteRecords.voteId, voteIds)));
    for (const x of mine) myMap.set(x.voteId, JSON.parse(x.optionIndexes));
  }

  return NextResponse.json({
    votes: rows.map((v) => {
      const myIdx = myMap.get(v.id);
      return {
        ...v,
        options: JSON.parse(v.options),
        total_count: countMap.get(v.id) ?? 0,
        has_voted: myMap.has(v.id),
        my_record: myIdx ? { optionIndexes: myIdx } : null,
      };
    }),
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
  const parsed = createVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }

  const [created] = await db
    .insert(votes)
    .values({
      classId,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      type: parsed.data.type,
      anonymous: parsed.data.anonymous ? 1 : 0,
      options: JSON.stringify(parsed.data.options),
      deadline: parsed.data.deadline ?? null,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return NextResponse.json({ vote: { ...created, options: JSON.parse(created.options) } }, { status: 201 });
}
