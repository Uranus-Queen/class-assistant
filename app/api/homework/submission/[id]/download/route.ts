import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { homework, submissions } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { isLeader, requireMember } from '@/lib/rbac';
import { readUpload } from '@/lib/upload';
import { contentDisposition, contentTypeForFilename, parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const submissionId = parsePositiveInt(id);
  if (!submissionId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [sub] = await db.select().from(submissions).where(eq(submissions.id, submissionId)).limit(1);
  if (!sub) return NextResponse.json({ error: '提交不存在' }, { status: 404 });

  const [hw] = await db.select().from(homework).where(eq(homework.id, sub.homeworkId)).limit(1);
  if (!hw) return NextResponse.json({ error: '作业不存在' }, { status: 404 });
  if (!(await requireMember(userId, hw.classId))) {
    return NextResponse.json({ error: '无权限' }, { status: 403 });
  }
  if (sub.userId !== userId && !(await isLeader(userId, hw.classId))) {
    return NextResponse.json({ error: '无权限' }, { status: 403 });
  }

  try {
    const data = await readUpload(sub.fileUrl);
    const out = new Uint8Array(data.byteLength);
    out.set(data);
    return new Response(out, {
      headers: {
        'Content-Type': contentTypeForFilename(sub.fileName),
        'Content-Disposition': contentDisposition(sub.fileName),
      },
    });
  } catch {
    return NextResponse.json({ error: '文件已丢失' }, { status: 404 });
  }
}
