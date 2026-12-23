'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, LogIn, Users, ArrowRight, LogOut, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

type ClassRow = {
  id: number;
  name: string;
  school: string | null;
  inviteCode: string;
  role: string;
};

export default function ClassHub() {
  const router = useRouter();
  const [user, setUser] = useState<{ nickname: string | null; username: string } | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [code, setCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  async function load() {
    const me = await fetch('/api/auth/me').then((r) =>
      r.ok ? r.json() : null
    );
    if (!me?.user) {
      router.push('/login');
      return;
    }
    setUser(me.user);
    const list = await fetch('/api/class').then((r) => r.json());
    setClasses(list.classes ?? []);
    setLoading(false);
  }

  useEffect(() => {
    // 进入班级列表时拉取当前用户与班级数据
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client fetch
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createClass(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const res = await fetch('/api/class', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, school: school || undefined }),
    });
    const d = await res.json();
    setCreating(false);
    if (!res.ok) {
      toast.error(d.error ?? '创建失败');
      return;
    }
    toast.success('班级已创建');
    setName('');
    setSchool('');
    setCreateOpen(false);
    load();
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('邀请码已复制');
    } catch {
      toast.error('复制失败');
    }
  }

  async function joinClass(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    const res = await fetch('/api/class/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: code.trim().toUpperCase() }),
    });
    const d = await res.json();
    setJoining(false);
    if (!res.ok) {
      toast.error(d.error ?? '加入失败');
      return;
    }
    toast.success('已加入班级');
    setCode('');
    setJoinOpen(false);
    load();
  }

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        加载中…
      </div>
    );

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold">我的班级</h1>
              {user && (
                <p className="text-xs text-muted-foreground">
                  {user.nickname || user.username}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={logout}>
              <LogOut /> 退出
            </Button>
            <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <LogIn /> 加入班级
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>加入班级</DialogTitle>
                  <DialogDescription>
                    输入 6 位邀请码加入已有班级。
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={joinClass} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">邀请码</Label>
                    <Input
                      id="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="如 A1B2C3"
                      maxLength={6}
                      className="uppercase"
                      required
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={joining}>
                      {joining ? '加入中…' : '加入'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus /> 创建班级
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>创建班级</DialogTitle>
                  <DialogDescription>
                    创建后你将作为管理员，并获得 6 位邀请码。
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={createClass} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">班级名称</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="如 高三(2)班"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="school">学校（可选）</Label>
                    <Input
                      id="school"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      placeholder="如 第一中学"
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={creating}>
                      {creating ? '创建中…' : '创建'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </header>

        <section className="mt-8">
          <h2 className="mb-3 text-sm text-muted-foreground">
            已加入的班级（{classes.length}）
          </h2>
          {classes.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                还没有班级，点击右上角「创建班级」或「加入班级」。
              </CardContent>
            </Card>
          ) : (
            <ul className="space-y-3">
              {classes.map((c) => (
                <li key={c.id}>
                  <Card>
                    <CardContent className="flex items-center justify-between p-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{c.name}</p>
                          <Badge
                            variant={
                              c.role === 'owner' ? 'default' : 'secondary'
                            }
                          >
                            {c.role === 'owner' ? '管理员' : '成员'}
                          </Badge>
                        </div>
                        <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>
                            {c.school ?? '—'} · 邀请码 {c.inviteCode}
                          </span>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 hover:text-foreground"
                            onClick={() => copyCode(c.inviteCode)}
                          >
                            <Copy className="h-3 w-3" /> 复制
                          </button>
                        </p>
                      </div>
                      <Button asChild variant="outline">
                        <Link href={`/class/${c.id}`}>
                          进入 <ArrowRight />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
