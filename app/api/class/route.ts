import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, withSqliteTransaction } from '@/db';
import { classes, classMembers } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { createClassSchema } from '@/lib/validate';
import { generateInviteCode } from '@/lib/invite';
import { isUniqueConstraintError } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const rows = await db
    .select({
      id: classes.id,
      name: classes.name,
      school: classes.school,
      department: classes.department,
      grade: classes.grade,
      inviteCode: classes.inviteCode,
      ownerId: classes.ownerId,
      createdAt: classes.createdAt,
      role: classMembers.role,
    })
    .from(classes)
    .innerJoin(classMembers, eq(classes.id, classMembers.classId))
    .where(eq(classMembers.userId, userId));

  return NextResponse.json({ classes: rows });
}

export async function POST(req: NextRequest) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createClassSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      const created = await withSqliteTransaction(async () => {
        const [cls] = await db
          .insert(classes)
          .values({
            name: parsed.data.name,
            school: parsed.data.school ?? null,
            department: parsed.data.department ?? null,
            grade: parsed.data.grade ?? null,
            inviteCode: generateInviteCode(),
            ownerId: userId,
            createdAt: new Date().toISOString(),
          })
          .returning();

        await db.insert(classMembers).values({
          userId,
          classId: cls.id,
          role: 'owner',
          joinedAt: new Date().toISOString(),
        });

        return cls;
      });

      return NextResponse.json({ class: created }, { status: 201 });
    } catch (err) {
      if (isUniqueConstraintError(err) && attempt < 7) continue;
      throw err;
    }
  }

  return NextResponse.json({ error: '邀请码生成失败，请重试' }, { status: 500 });
}
