import { NextResponse, type NextRequest } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { resourceFiles } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { readUpload } from '@/lib/upload';
import { contentDisposition, contentTypeForFilename, parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

// C2（安全修复）：文件下载原完全无鉴权，任意匿名用户遍历 file ID 即可公开下载全部作业/资料。
// 现要求登录 + 班级成员资格。
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { id } = await params;
  const fileId = parsePositiveInt(id);
  if (!fileId) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [file] = await db.select().from(resourceFiles).where(eq(resourceFiles.id, fileId)).limit(1);
  if (!file) return NextResponse.json({ error: '文件不存在' }, { status: 404 });
  if (!(await requireMember(userId, file.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  let data: Uint8Array;
  try {
    data = await readUpload(file.fileUrl);
  } catch {
    return NextResponse.json({ error: '文件已丢失' }, { status: 404 });
  }

  try {
    await db
      .update(resourceFiles)
      .set({ downloadCount: sql`download_count + 1` })
      .where(eq(resourceFiles.id, fileId));
  } catch {
    // 计数失败不影响已经读出的文件内容。
  }

  const out = new Uint8Array(data.byteLength);
  out.set(data);
  return new Response(out, {
    headers: {
      'Content-Type': contentTypeForFilename(file.name),
      'Content-Disposition': contentDisposition(file.name),
    },
  });
}
