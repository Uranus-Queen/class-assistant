import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';

const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? resolve(process.env.UPLOAD_DIR)
  : join(/* turbopackIgnore: true */ process.cwd(), 'data', 'uploads');

export type UploadKind = 'submissions' | 'resources';

// H2（安全修复）：上传体积上限 50MB（NFR 量化指标，形同虚设 → 强制）。
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

// H3（安全修复）：资源文件类型白名单。作业提交沿用各作业自身 allowed_exts 规则；
// 班级资料库仅放行常见文档 / 表格 / 演示 / 图片 / 音视频 / 压缩包，阻断可执行文件等危险类型。
export const ALLOWED_RESOURCE_EXTS = new Set([
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md',
  'zip', 'rar', '7z',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp',
  'mp4', 'mp3', 'wav', 'ogg', 'webm',
]);

export async function saveUpload(
  file: File,
  kind: UploadKind,
  userId: number,
): Promise<{ saveName: string; fileUrl: string; size: number }> {
  const ext = extname(file.name);
  const saveName = `${userId}_${kind}_${Date.now()}${ext}`;
  const dir = join(UPLOAD_DIR, kind);
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(join(dir, saveName), buf);
  return { saveName, fileUrl: `/uploads/${kind}/${saveName}`, size: file.size };
}

export async function deleteUpload(fileUrl: string): Promise<void> {
  try {
    await unlink(uploadDiskPath(fileUrl));
  } catch {
    // 入库失败时尽力删除孤儿文件，磁盘缺失不影响主流程。
  }
}

// fileUrl 形如 /uploads/submissions/NAME，还原为磁盘绝对路径
export function uploadDiskPath(fileUrl: string): string {
  const rel = fileUrl.replace(/^\/uploads\//, '');
  const resolved = resolve(UPLOAD_DIR, rel);
  const root = resolve(UPLOAD_DIR);
  if (resolved !== root && !resolved.startsWith(root + sep)) {
    throw new Error('invalid upload path');
  }
  return resolved;
}

export function fileExt(name: string): string {
  return extname(name).replace(/^\./, '').toLowerCase();
}

export async function readUpload(fileUrl: string): Promise<Uint8Array> {
  return new Uint8Array(await readFile(uploadDiskPath(fileUrl)));
}
