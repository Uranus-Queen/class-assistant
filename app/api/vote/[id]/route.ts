import { NextResponse, type NextRequest } from 'next/server';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { voteRecords, votes } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(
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

  const [countRow] = await db
    .select({ c: sql<number>`count(*)` })
    .from(voteRecords)
    .where(eq(voteRecords.voteId, voteId));
  const [myRecord] = await db
    .select()
    .from(voteRecords)
    .where(and(eq(voteRecords.voteId, voteId), eq(voteRecords.userId, userId)))
    .limit(1);

  const options: string[] = JSON.parse(vote.options);
  const myOptionIndexes: number[] = myRecord ? JSON.parse(myRecord.optionIndexes) : [];

  return NextResponse.json({
    vote: { ...vote, options },
    total_count: Number(countRow?.c ?? 0),
    has_voted: !!myRecord,
    my_record: { optionIndexes: myOptionIndexes },
  });
}
