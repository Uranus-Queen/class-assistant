'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  FileText,
  FolderOpen,
  Vote as VoteIcon,
  Bell,
  Upload,
  Eye,
  CheckCircle2,
  Download,
  Send,
  Users,
  Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type ClassInfo = {
  id: number;
  name: string;
  school: string | null;
  inviteCode: string;
};
type ClassDetail = { class: ClassInfo; member_count: number; my_role: string | null };
type HomeworkRow = {
  id: number;
  title: string;
  description: string | null;
  namingRule: string | null;
  allowedExts: string | null;
  deadline: string | null;
  submission_count: number;
};
type FolderRow = { id: number; name: string };
type VoteRow = {
  id: number;
  title: string;
  type: string;
  options: string[];
  deadline: string | null;
  total_count: number;
  has_voted: boolean;
};
type NotificationRow = {
  id: number;
  title: string;
  content: string | null;
  is_read: boolean;
};
type SubmissionRow = {
  id: number;
  fileName: string;
  version: number;
  nickname?: string | null;
};
type ResourceFileRow = { id: number; name: string; downloadCount: number };

export default function ClassWorkspace() {
  const params = useParams();
  const classId = Number(params.id);
  const router = useRouter();

  const [detail, setDetail] = useState<ClassDetail | null>(null);
  const [homeworks, setHomeworks] = useState<HomeworkRow[]>([]);
  const [folders, setFolders] = useState<FolderRow[]>([]);
  const [votes, setVotes] = useState<VoteRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [now] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwNaming, setHwNaming] = useState('');
  const [hwExts, setHwExts] = useState('');
  const [hwDeadline, setHwDeadline] = useState('');
  const [folderName, setFolderName] = useState('');
  const [voteTitle, setVoteTitle] = useState('');
  const [voteOptions, setVoteOptions] = useState('');
  const [voteType, setVoteType] = useState<'single' | 'multiple'>('single');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifContent, setNotifContent] = useState('');

  const isOwner = detail?.my_role === 'owner';

  const loadAll = useCallback(async () => {
    const cd = await fetch(`/api/class/${classId}`);
    if (cd.status === 401) {
      router.push('/login');
      return;
    }
    if (cd.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    if (!cd.ok) {
      toast.error('班级加载失败');
      setLoading(false);
      return;
    }
    const [ch, cf, cv, cn] = await Promise.all([
      fetch(`/api/class/${classId}/homework`),
      fetch(`/api/class/${classId}/resource/folders`),
      fetch(`/api/class/${classId}/vote`),
      fetch(`/api/class/${classId}/notification`),
    ]);
    const [d, hw, fo, vo, no] = await Promise.all(
      [cd, ch, cf, cv, cn].map((r) => r.json()),
    );
    setDetail(d);
    setHomeworks(hw.homeworks ?? []);
    setFolders(fo.folders ?? []);
    setVotes(vo.votes ?? []);
    setNotifications(no.notifications ?? []);
    setLoading(false);
  }, [classId, router]);

  useEffect(() => {
    // 进入班级工作区时拉取详情与四个模块列表
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client fetch
    loadAll();
  }, [loadAll]);

  async function postJson(url: string, body: object) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error ?? '操作失败');
    return { res, d };
  }

  async function createHomework(e: React.FormEvent) {
    e.preventDefault();
    const { res } = await postJson(`/api/class/${classId}/homework`, {
      title: hwTitle,
      description: hwDesc || undefined,
      naming_rule: hwNaming || undefined,
      allowed_exts: hwExts || undefined,
      deadline: hwDeadline || undefined,
    });
    if (res.ok) {
      setHwTitle('');
      setHwDesc('');
      setHwNaming('');
      setHwExts('');
      setHwDeadline('');
      toast.success('作业已发布');
      loadAll();
    }
  }

  async function createFolder(e: React.FormEvent) {
    e.preventDefault();
    const { res } = await postJson(`/api/class/${classId}/resource/folders`, {
      name: folderName,
    });
    if (res.ok) {
      setFolderName('');
      toast.success('文件夹已创建');
      loadAll();
    }
  }

  async function createVote(e: React.FormEvent) {
    e.preventDefault();
    const options = voteOptions
      .split(/[\n,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (options.length < 2) {
      toast.error('至少填写两个选项');
      return;
    }
    const { res } = await postJson(`/api/class/${classId}/vote`, {
      title: voteTitle,
      type: voteType,
      options,
    });
    if (res.ok) {
      setVoteTitle('');
      setVoteOptions('');
      setVoteType('single');
      toast.success('投票已发起');
      loadAll();
    }
  }

  async function createNotification(e: React.FormEvent) {
    e.preventDefault();
    const { res } = await postJson(`/api/class/${classId}/notification`, {
      title: notifTitle,
      content: notifContent || undefined,
    });
    if (res.ok) {
      setNotifTitle('');
      setNotifContent('');
      toast.success('通知已发布');
      loadAll();
    }
  }

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        加载中…
      </div>
    );

  if (forbidden)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-muted-foreground">
        <p className="text-lg">无权限访问该班级</p>
        <Link href="/class" className="text-sm text-primary hover:underline">
          返回我的班级
        </Link>
      </div>
    );

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <header>
          <Link
            href="/class"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> 我的班级
          </Link>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Users className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold">
                  {detail?.class.name}
                </h1>
                <p className="text-xs text-muted-foreground">
                  {detail?.class.school ?? '—'} · {detail?.member_count} 人 · 我的角色{' '}
                  {detail?.my_role === 'owner' ? '管理员' : '成员'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:ml-auto">
              {detail?.class.inviteCode && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(detail.class.inviteCode);
                      toast.success('邀请码已复制');
                    } catch {
                      toast.error('复制失败');
                    }
                  }}
                >
                  <Copy /> {detail.class.inviteCode}
                </Button>
              )}
              {isOwner && (
                <Badge variant="default" className="whitespace-nowrap">
                  管理员
                </Badge>
              )}
            </div>
          </div>
        </header>

        <Tabs defaultValue="homework" className="mt-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="homework">
              <FileText className="h-4 w-4" /> 作业
            </TabsTrigger>
            <TabsTrigger value="resource">
              <FolderOpen className="h-4 w-4" /> 资料
            </TabsTrigger>
            <TabsTrigger value="vote">
              <VoteIcon className="h-4 w-4" /> 投票
            </TabsTrigger>
            <TabsTrigger value="notification">
              <Bell className="h-4 w-4" /> 通知
            </TabsTrigger>
          </TabsList>

          {/* 作业 */}
          <TabsContent value="homework">
            {isOwner && (
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="text-base">发布作业</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <form onSubmit={createHomework} className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={hwTitle}
                      onChange={(e) => setHwTitle(e.target.value)}
                      placeholder="作业标题"
                      required
                    />
                    <Button type="submit">
                      <Send /> 发布
                    </Button>
                  </form>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="hwDesc">说明（可选）</Label>
                      <Input
                        id="hwDesc"
                        value={hwDesc}
                        onChange={(e) => setHwDesc(e.target.value)}
                        placeholder="作业要求"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="hwDeadline">截止时间（可选）</Label>
                      <Input
                        id="hwDeadline"
                        type="datetime-local"
                        value={hwDeadline}
                        onChange={(e) => setHwDeadline(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="hwNaming">命名规则（可选，正则）</Label>
                      <Input
                        id="hwNaming"
                        value={hwNaming}
                        onChange={(e) => setHwNaming(e.target.value)}
                        placeholder="如 ^\d{10}姓名"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="hwExts">允许扩展名（可选，逗号分隔）</Label>
                      <Input
                        id="hwExts"
                        value={hwExts}
                        onChange={(e) => setHwExts(e.target.value)}
                        placeholder="如 pdf,docx,zip"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            <div className="space-y-3">
              {homeworks.map((hw) => (
                <HomeworkItem
                  key={hw.id}
                  hw={hw}
                  isOwner={isOwner}
                  now={now}
                  onChange={loadAll}
                />
              ))}
              {homeworks.length === 0 && (
                <p className="text-sm text-muted-foreground">暂无作业</p>
              )}
            </div>
          </TabsContent>

          {/* 资料 */}
          <TabsContent value="resource">
            {isOwner && (
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="text-base">新建文件夹</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={createFolder} className="flex gap-2">
                    <Input
                      value={folderName}
                      onChange={(e) => setFolderName(e.target.value)}
                      placeholder="文件夹名称"
                      required
                    />
                    <Button type="submit">
                      <FolderOpen /> 新建
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
            <div className="space-y-3">
              {folders.map((f) => (
                <FolderItem key={f.id} folder={f} />
              ))}
              {folders.length === 0 && (
                <p className="text-sm text-muted-foreground">暂无文件夹</p>
              )}
            </div>
          </TabsContent>

          {/* 投票 */}
          <TabsContent value="vote">
            {isOwner && (
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="text-base">发起投票</CardTitle>
                  <CardDescription>
                    选项用逗号或换行分隔
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="voteTitle">投票标题</Label>
                    <Input
                      id="voteTitle"
                      value={voteTitle}
                      onChange={(e) => setVoteTitle(e.target.value)}
                      placeholder="投票标题"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="voteOptions">选项</Label>
                    <Input
                      id="voteOptions"
                      value={voteOptions}
                      onChange={(e) => setVoteOptions(e.target.value)}
                      placeholder="如 同意, 反对, 弃权"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="voteType">投票类型</Label>
                    <select
                      id="voteType"
                      value={voteType}
                      onChange={(e) => setVoteType(e.target.value as 'single' | 'multiple')}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="single">单选</option>
                      <option value="multiple">多选</option>
                    </select>
                  </div>
                  <Button type="button" onClick={createVote}>
                    <VoteIcon /> 发起
                  </Button>
                </CardContent>
              </Card>
            )}
            <div className="space-y-3">
              {votes.map((v) => (
                <VoteItem key={v.id} vote={v} now={now} onChange={loadAll} />
              ))}
              {votes.length === 0 && (
                <p className="text-sm text-muted-foreground">暂无投票</p>
              )}
            </div>
          </TabsContent>

          {/* 通知 */}
          <TabsContent value="notification">
            {isOwner && (
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle className="text-base">发布通知</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={createNotification} className="space-y-3">
                    <Input
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      placeholder="通知标题"
                      required
                    />
                    <textarea
                      value={notifContent}
                      onChange={(e) => setNotifContent(e.target.value)}
                      placeholder="通知正文（可选）"
                      rows={3}
                      className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <Button type="submit">
                      <Send /> 发布
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
            <div className="space-y-3">
              {notifications.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  isOwner={isOwner}
                  onChange={loadAll}
                />
              ))}
              {notifications.length === 0 && (
                <p className="text-sm text-muted-foreground">暂无通知</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function HomeworkItem({
  hw,
  isOwner,
  now,
  onChange,
}: {
  hw: HomeworkRow;
  isOwner: boolean;
  now: number;
  onChange: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [subs, setSubs] = useState<SubmissionRow[] | null>(null);
  const [mine, setMine] = useState<SubmissionRow | null>(null);
  const closed = Boolean(hw.deadline && Date.parse(hw.deadline) < now);

  useEffect(() => {
    fetch(`/api/homework/${hw.id}/my`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMine(d?.submission ?? null))
      .catch(() => {});
  }, [hw.id, hw.submission_count]);

  async function submit() {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/homework/${hw.id}/submit`, {
      method: 'POST',
      body: fd,
    });
    if (res.ok) {
      toast.success('提交成功');
      setFile(null);
      onChange();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error ?? '提交失败');
    }
  }

  async function loadSubs() {
    const d = await fetch(`/api/homework/${hw.id}/submissions`).then((r) =>
      r.json()
    );
    setSubs(d.submissions ?? []);
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-medium">{hw.title}</p>
          <div className="flex items-center gap-2">
            {closed && <Badge variant="secondary">已截止</Badge>}
            <Badge variant="secondary">已提交 {hw.submission_count}</Badge>
          </div>
        </div>
        {hw.description && (
          <p className="mt-2 text-sm text-muted-foreground">{hw.description}</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          {hw.deadline ? `截止 ${new Date(hw.deadline).toLocaleString('zh-CN')}` : '无截止时间'}
          {hw.allowedExts ? ` · 允许 ${hw.allowedExts}` : ''}
          {hw.namingRule ? ` · 命名 ${hw.namingRule}` : ''}
        </p>
        {mine && (
          <p className="mt-2 text-xs text-primary">
            我的提交：{mine.fileName} · v{mine.version}{' '}
            <a
              href={`/api/homework/submission/${mine.id}/download`}
              className="underline-offset-2 hover:underline"
            >
              下载
            </a>
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={closed}
            className="text-xs text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-foreground"
          />
          <Button size="sm" variant="outline" onClick={submit} disabled={!file || closed}>
            <Upload /> 提交
          </Button>
          {isOwner && (
            <Button size="sm" variant="ghost" onClick={loadSubs}>
              <Eye /> 查看提交
            </Button>
          )}
        </div>
        {subs && (
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <span>
                  {s.nickname} · {s.fileName} · v{s.version}
                </span>
                <a
                  href={`/api/homework/submission/${s.id}/download`}
                  className="text-primary hover:underline"
                >
                  下载
                </a>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function FolderItem({ folder }: { folder: FolderRow }) {
  const [files, setFiles] = useState<ResourceFileRow[] | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function loadFiles() {
    const d = await fetch(`/api/resource/folder/${folder.id}/files`).then(
      (r) => r.json()
    );
    setFiles(d.files ?? []);
  }

  async function upload() {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/resource/folder/${folder.id}/files`, {
      method: 'POST',
      body: fd,
    });
    if (res.ok) {
      toast.success('上传成功');
      setFile(null);
      loadFiles();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error ?? '上传失败');
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-medium">
            <FolderOpen className="h-4 w-4 text-primary" /> {folder.name}
          </p>
          <Button size="sm" variant="ghost" onClick={loadFiles}>
            <Eye /> 查看文件
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="file"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="text-xs text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-foreground"
          />
          <Button size="sm" variant="outline" onClick={upload} disabled={!file}>
            <Upload /> 上传
          </Button>
        </div>
        {files && (
          <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-2">
                <Download className="h-3 w-3" />
                <a
                  href={`/api/resource/file/${f.id}/download`}
                  className="hover:text-primary"
                >
                  {f.name}
                </a>
                <span>· 下载 {f.downloadCount}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function VoteItem({
  vote,
  now,
  onChange,
}: {
  vote: VoteRow;
  now: number;
  onChange: () => void;
}) {
  const [results, setResults] = useState<
    { option: string; index: number; count: number }[] | null
  >(null);
  const [picked, setPicked] = useState<number[]>([]);

  const multiple = vote.type === 'multiple';

  function toggle(idx: number) {
    if (vote.has_voted) return;
    setPicked((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  }

  async function cast(explicit?: number[]) {
    const indexes = explicit ?? (multiple ? picked : []);
    if (indexes.length === 0) {
      toast.error('请至少选择一个选项');
      return;
    }
    const res = await fetch(`/api/vote/${vote.id}/cast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ option_indexes: indexes }),
    });
    if (res.ok) {
      toast.success('投票成功');
      setPicked([]);
      onChange();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error ?? '投票失败');
    }
  }

  async function showResults() {
    const d = await fetch(`/api/vote/${vote.id}/results`).then((r) => r.json());
    setResults(d.results);
  }

  const total = vote.total_count || 0;
  const closed = Boolean(vote.deadline && Date.parse(vote.deadline) < now);

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="font-medium">{vote.title}</p>
          <Badge variant="secondary">
            共 {total} 票 · {multiple ? '多选' : '单选'}
          </Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {vote.options.map((opt: string, i: number) => {
            const selected = picked.includes(i);
            return (
                <Button
                  key={i}
                  size="sm"
                  variant={selected ? 'default' : 'outline'}
                  disabled={vote.has_voted || closed}
                  onClick={() => (multiple ? toggle(i) : cast([i]))}
                >
                {opt}
              </Button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-3 text-xs">
          {vote.has_voted && (
            <span className="flex items-center gap-1 text-primary">
              <CheckCircle2 className="h-3 w-3" /> 已投票
            </span>
          )}
          {closed && !vote.has_voted && (
            <span className="text-muted-foreground">已截止</span>
          )}
          {multiple && !vote.has_voted && !closed && (
            <Button size="sm" variant="ghost" onClick={() => cast()}>
              <Send /> 提交投票
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={showResults}>
            <Eye /> 查看结果
          </Button>
        </div>
        {results && (
          <div className="mt-3 space-y-2">
            {results.map((r) => {
              const pct = total ? Math.round((r.count / total) * 100) : 0;
              return (
                <div key={r.index}>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{r.option}</span>
                    <span>
                      {r.count} 票 · {pct}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function NotificationItem({
  notification,
  onChange,
  isOwner,
}: {
  notification: NotificationRow;
  onChange: () => void;
  isOwner: boolean;
}) {
  const [stats, setStats] = useState<{ read_count: number; total_members: number } | null>(null);

  async function markRead() {
    const res = await fetch(`/api/notification/${notification.id}/read`, {
      method: 'POST',
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      toast.error(d.error ?? '标记已读失败');
      return;
    }
    onChange();
  }

  async function loadStats() {
    const d = await fetch(`/api/notification/${notification.id}/stats`).then((r) => r.json());
    if (d.read_count !== undefined) setStats({ read_count: d.read_count, total_members: d.total_members });
  }

  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="font-medium">{notification.title}</p>
            {notification.is_read ? (
              <Badge variant="secondary">已读</Badge>
            ) : (
              <Badge variant="default">未读</Badge>
            )}
          </div>
          {notification.content && (
            <p className="mt-1 text-sm text-muted-foreground">
              {notification.content}
            </p>
          )}
          {isOwner && stats && (
            <p className="mt-1 text-xs text-muted-foreground">
              已读 {stats.read_count} / 共 {stats.total_members} 人
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {!notification.is_read && (
            <Button size="sm" variant="outline" onClick={markRead}>
              <CheckCircle2 /> 标记已读
            </Button>
          )}
          {isOwner && (
            <Button size="sm" variant="ghost" onClick={loadStats}>
              <Eye /> 已读统计
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
