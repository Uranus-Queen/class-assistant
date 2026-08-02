import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { classMembers } from '@/db/schema';

// 班级内仅 owner（创建者）可发布作业 / 资料 / 投票 / 通知。
// Go 端原为 owner | monitor，本应用当前仅区分 owner 与 member。
export async function isLeader(userId: number, classId: number): Promise<boolean> {
  const [m] = await db
    .select()
    .from(classMembers)
    .where(
      and(
        eq(classMembers.userId, userId),
        eq(classMembers.classId, classId),
        eq(classMembers.role, 'owner'),
      ),
    )
    .limit(1);
  return !!m;
}

// H1（安全修复）：成员校验。任何班级私域读/写操作前必须先确认 userId 属于该班级，
// 杜绝"任意登录用户可读/提交/上传到任意班级"的越权。owner 与 member 均视为成员。
export async function requireMember(userId: number, classId: number): Promise<boolean> {
  const [m] = await db
    .select()
    .from(classMembers)
    .where(and(eq(classMembers.userId, userId), eq(classMembers.classId, classId)))
    .limit(1);
  return !!m;
}
