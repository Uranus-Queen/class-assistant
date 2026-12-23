import { NextResponse, type NextRequest } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { voteRecords, votes } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { castVoteSchema } from '@/lib/validate';
import { isUniqueConstraintError, parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const voteId = parsePositiveInt(id);
  if (!voteId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [vote] = await db.select().from(votes).where(eq(votes.id, voteId)).limit(1);
  if (!vote) return NextResponse.json({ error: '投票不存在' }, { status: 404 });
  if (!(await requireMember(userId, vote.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  if (vote.deadline && new Date(vote.deadline).getTime() < Date.now()) {
    return NextResponse.json({ error: '投票已截止' }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(voteRecords)
    .where(and(eq(voteRecords.voteId, voteId), eq(voteRecords.userId, userId)))
    .limit(1);
  if (existing) return NextResponse.json({ error: '已投过票' }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = castVoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }

  const indexes = parsed.data.option_indexes;
  if (new Set(indexes).size !== indexes.length) {
    return NextResponse.json({ error: '选项不能重复' }, { status: 400 });
  }
  if (vote.type === 'single' && indexes.length !== 1) {
    return NextResponse.json({ error: '单选投票只能选择一个选项' }, { status: 400 });
  }

  const options: string[] = JSON.parse(vote.options);
  if (indexes.some((i) => i < 0 || i >= options.length)) {
    return NextResponse.json({ error: '选项越界' }, { status: 400 });
  }

  try {
    const [created] = await db
      .insert(voteRecords)
      .values({
        voteId,
        userId,
        optionIndexes: JSON.stringify(indexes),
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json({ record: created }, { status: 201 });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json({ error: '已投过票' }, { status: 400 });
    }
    throw err;
  }
}
