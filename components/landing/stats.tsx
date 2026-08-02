'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'framer-motion';
import { Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Reveal, RevealGroup, RevealItem } from './reveal';

function Counter({ to, format, suffix }: { to: number; format?: (n: number) => string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(reduce ? to : 0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, to, {
      duration: 1.6,
      ease: 'easeOut',
      onUpdate: (v) => setVal(v),
    });
    return () => controls.stop();
  }, [inView, to, reduce]);

  const text = format ? format(val) : Math.round(val).toString();
  return (
    <span ref={ref}>
      {text}
      {suffix}
    </span>
  );
}

const stats = [
  { to: 12000, format: (n: number) => Math.round(n).toLocaleString('zh-CN'), suffix: '+', label: '活跃班级' },
  { to: 380000, format: (n: number) => Math.round(n).toLocaleString('zh-CN'), suffix: '+', label: '师生用户' },
  { to: 5200000, format: (n: number) => Math.round(n).toLocaleString('zh-CN'), suffix: '+', label: '作业提交' },
  { to: 99, suffix: '%', label: '用户满意度' },
];

const reviews = [
  {
    quote: '以前作业靠微信群刷屏，现在一个工作台全搞定。家长也终于不用翻聊天记录了。',
    name: '李老师',
    role: '初中班主任',
  },
  {
    quote: '资料库和投票功能太实用了，班会选题一键投票，结果直接图表呈现。',
    name: '王同学',
    role: '高三学生',
  },
  {
    quote: '支持私有部署是我们选型的关键。数据留在自己服务器，合规无忧。',
    name: '陈主任',
    role: '学校信息中心',
  },
];

export function Stats() {
  return (
    <section id="stats" className="relative border-y border-border/60 bg-muted/30 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">被真实课堂广泛验证</h2>
          <p className="mt-4 text-muted-foreground">轻量、开源、可自托管，正在服务越来越多的班级。</p>
        </Reveal>

        <RevealGroup className="mt-12 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {stats.map((s) => (
            <RevealItem key={s.label}>
              <div className="text-center">
                <div className="bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-4xl font-bold text-transparent sm:text-5xl">
                  <Counter to={s.to} format={s.format} suffix={s.suffix} />
                </div>
                <div className="mt-2 text-sm text-muted-foreground">{s.label}</div>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>

        <div id="testimonials" className="mt-20 scroll-mt-24">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">听听他们怎么说</h3>
          </Reveal>
          <RevealGroup className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <RevealItem key={r.name}>
                <Card className="h-full">
                  <CardContent className="pt-6">
                    <div className="flex gap-0.5 text-primary">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-foreground/90">“{r.quote}”</p>
                    <div className="mt-5 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                        {r.name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{r.name}</div>
                        <div className="text-xs text-muted-foreground">{r.role}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  );
}
