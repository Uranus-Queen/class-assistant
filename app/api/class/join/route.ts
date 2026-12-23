import { NextResponse, type NextRequest } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { classes, classMembers } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { joinClassSchema } from '@/lib/validate';
import { isUniqueConstraintError } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = joinClassSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: '参数无效' }, { status: 400 });

  const [cls] = await db
    .select()
    .from(classes)
    .where(eq(classes.inviteCode, parsed.data.invite_code))
    .limit(1);
  if (!cls) return NextResponse.json({ error: '邀请码无效' }, { status: 404 });

  const [existing] = await db
    .select()
    .from(classMembers)
    .where(and(eq(classMembers.classId, cls.id), eq(classMembers.userId, userId)))
    .limit(1);
  if (existing) return NextResponse.json({ error: '已加入该班级' }, { status: 409 });

  try {
    await db.insert(classMembers).values({
      userId,
      classId: cls.id,
      role: 'member',
      joinedAt: new Date().toISOString(),
    });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return NextResponse.json({ error: '已加入该班级' }, { status: 409 });
    }
    throw err;
  }

  return NextResponse.json({ ok: true, class: cls });
}
