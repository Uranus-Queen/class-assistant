import Link from 'next/link';
import { BookOpen } from 'lucide-react';

const columns = [
  {
    title: '产品',
    links: [
      { label: '核心功能', href: '#features' },
      { label: '数据证明', href: '#stats' },
      { label: '用户评价', href: '#testimonials' },
      { label: '开始使用', href: '#cta' },
    ],
  },
  {
    title: '资源',
    links: [
      { label: '使用文档', href: '#' },
      { label: '部署指南', href: '#' },
      { label: '更新日志', href: '#' },
      { label: '开源仓库', href: '#' },
    ],
  },
  {
    title: '关于',
    links: [
      { label: '项目理念', href: '#' },
      { label: '隐私政策', href: '#' },
      { label: '服务条款', href: '#' },
      { label: '联系我们', href: '#' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">班级助手</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            轻量、开源、可私有部署的班级协作工作台。数据主权，始终在你手中。
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <div className="text-sm font-semibold">{col.title}</div>
            <ul className="mt-4 space-y-3">
              {col.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} 班级助手 · 开源项目</span>
          <span>使用 Next.js · shadcn/ui · Framer Motion 构建</span>
        </div>
      </div>
    </footer>
  );
}
