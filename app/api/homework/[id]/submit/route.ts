import { NextResponse, type NextRequest } from 'next/server';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { homework, submissions } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { saveUpload, deleteUpload, fileExt, MAX_UPLOAD_BYTES } from '@/lib/upload';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function POST(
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
  if (!(await requireMember(userId, hw.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  if (hw.deadline && new Date(hw.deadline).getTime() < Date.now()) {
    return NextResponse.json({ error: '已超过截止时间' }, { status: 400 });
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: '请上传文件' }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: '文件过大，上限 50MB' }, { status: 413 });
  }

  if (hw.namingRule) {
    const nameWithoutExt = file.name.replace(/\.[^.]+$/, '');
    try {
      if (!new RegExp(hw.namingRule).test(nameWithoutExt)) {
        return NextResponse.json({ error: '文件名不符合命名规范' }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: '作业命名规则无效' }, { status: 400 });
    }
  }

  if (hw.allowedExts) {
    const ext = fileExt(file.name);
    const allowed = hw.allowedExts.split(',').map((s) => s.trim().toLowerCase());
    if (!allowed.includes(ext)) {
      return NextResponse.json({ error: '不支持的文件类型' }, { status: 400 });
    }
  }

  const { fileUrl, size } = await saveUpload(file, 'submissions', userId);

  try {
    const [latest] = await db
      .select()
      .from(submissions)
      .where(and(eq(submissions.homeworkId, homeworkId), eq(submissions.userId, userId)))
      .orderBy(desc(submissions.version))
      .limit(1);
    const version = (latest?.version ?? 0) + 1;

    const [created] = await db
      .insert(submissions)
      .values({
        homeworkId,
        userId,
        fileName: file.name,
        fileUrl,
        fileSize: size,
        version,
        submittedAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json({ submission: created }, { status: 201 });
  } catch (err) {
    await deleteUpload(fileUrl);
    throw err;
  }
}
