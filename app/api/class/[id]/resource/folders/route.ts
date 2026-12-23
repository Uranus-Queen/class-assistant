import { NextResponse, type NextRequest } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { resourceFolders } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { createFolderSchema } from '@/lib/validate';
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

  const folders = await db
    .select()
    .from(resourceFolders)
    .where(eq(resourceFolders.classId, classId))
    .orderBy(asc(resourceFolders.createdAt));

  return NextResponse.json({ folders });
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
  const parsed = createFolderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数无效', details: parsed.error.flatten() }, { status: 400 });
  }

  const [created] = await db
    .insert(resourceFolders)
    .values({
      classId,
      name: parsed.data.name,
      parentId: parsed.data.parent_id ?? null,
      isPublic: parsed.data.is_public ? 1 : 0,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return NextResponse.json({ folder: created }, { status: 201 });
}
