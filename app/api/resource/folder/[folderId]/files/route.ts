import { NextResponse, type NextRequest } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { resourceFiles, resourceFolders } from '@/db/schema';
import { getUserIdFromReq } from '@/lib/auth';
import { requireMember } from '@/lib/rbac';
import { saveUpload, deleteUpload, fileExt, MAX_UPLOAD_BYTES, ALLOWED_RESOURCE_EXTS } from '@/lib/upload';
import { parsePositiveInt } from '@/lib/http';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ folderId: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { folderId } = await params;
  const fid = parsePositiveInt(folderId);
  if (!fid) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [folder] = await db
    .select()
    .from(resourceFolders)
    .where(eq(resourceFolders.id, fid))
    .limit(1);
  if (!folder) return NextResponse.json({ error: '文件夹不存在' }, { status: 404 });
  if (!(await requireMember(userId, folder.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const files = await db
    .select()
    .from(resourceFiles)
    .where(eq(resourceFiles.folderId, fid))
    .orderBy(desc(resourceFiles.createdAt));

  return NextResponse.json({ files });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ folderId: string }> },
) {
  const userId = await getUserIdFromReq(req);
  if (!userId) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const { folderId } = await params;
  const fid = parsePositiveInt(folderId);
  if (!fid) return NextResponse.json({ error: '参数错误' }, { status: 400 });

  const [folder] = await db
    .select()
    .from(resourceFolders)
    .where(eq(resourceFolders.id, fid))
    .limit(1);
  if (!folder) return NextResponse.json({ error: '文件夹不存在' }, { status: 404 });
  if (!(await requireMember(userId, folder.classId))) return NextResponse.json({ error: '无权限' }, { status: 403 });

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: '请上传文件' }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: '文件过大，上限 50MB' }, { status: 413 });
  }
  const ext = fileExt(file.name);
  if (!ALLOWED_RESOURCE_EXTS.has(ext)) {
    return NextResponse.json({ error: `不支持的文件类型：.${ext || '未知'}` }, { status: 400 });
  }

  const { fileUrl, size } = await saveUpload(file, 'resources', userId);

  try {
    const [created] = await db
      .insert(resourceFiles)
      .values({
        folderId: fid,
        classId: folder.classId,
        name: file.name,
        fileUrl,
        fileSize: size,
        fileType: ext,
        uploadedBy: userId,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json({ file: created }, { status: 201 });
  } catch (err) {
    await deleteUpload(fileUrl);
    throw err;
  }
}
