'use client';

import Link from 'next/link';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnimatedBackground } from './background';
import type { SiteUser } from './navbar';

export function Hero({ user }: { user: SiteUser }) {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, reduce ? 0 : 120]);
  const opacity = useTransform(scrollY, [0, 500], [1, reduce ? 1 : 0]);

  return (
    <section className="relative isolate overflow-hidden pt-28 pb-20 sm:pt-36">
      <AnimatedBackground />

      <motion.div style={{ y, opacity }} className="relative mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-4 py-1.5 text-sm text-muted-foreground backdrop-blur"
          >
            <Sparkles className="h-4 w-4 text-primary" />
            开源 · 自托管 · 数据主权始终在你手中
          </motion.div>

          <motion.h1
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 text-balance text-4xl font-bold tracking-tight sm:text-6xl"
          >
            让班级协作
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              简单、高效
            </span>
            、一目了然
          </motion.h1>

          <motion.p
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground"
          >
            作业、资料、投票、通知，统一在一个轻量工作台。
            无需微信绑架，支持私有部署，老师与学生零门槛上手。
          </motion.p>

          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <motion.div whileHover={{ scale: reduce ? 1 : 1.04 }} whileTap={{ scale: 0.96 }}>
              <Button asChild size="lg" className="group w-full sm:w-auto">
                <Link href={user ? '/class' : '/login'}>
                  {user ? '进入控制台' : '免费开始'}
                  <ArrowRight className="transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: reduce ? 1 : 1.04 }} whileTap={{ scale: 0.96 }}>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <a href="#features">查看核心功能</a>
              </Button>
            </motion.div>
          </motion.div>
        </div>

        {/* 玻璃拟态预览卡 */}
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-16 max-w-4xl"
        >
          <div className="rounded-2xl border border-border/70 bg-card/60 p-3 shadow-2xl shadow-primary/10 backdrop-blur-xl">
            <div className="flex items-center gap-1.5 px-2 pb-3 pt-1">
              <span className="h-3 w-3 rounded-full bg-destructive/70" />
              <span className="h-3 w-3 rounded-full bg-primary/50" />
              <span className="h-3 w-3 rounded-full bg-muted-foreground/40" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { t: '作业', v: '12 待批改', c: 'from-primary/30' },
                { t: '资料', v: '38 份共享', c: 'from-primary/20' },
                { t: '投票', v: '3 进行中', c: 'from-primary/25' },
              ].map((card) => (
                <div
                  key={card.t}
                  className={`rounded-xl border border-border/60 bg-gradient-to-br ${card.c} to-transparent p-4`}
                >
                  <div className="text-sm text-muted-foreground">{card.t}</div>
                  <div className="mt-1 text-xl font-semibold">{card.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex h-24 items-end gap-2 rounded-xl border border-border/60 bg-background/40 p-3">
              {[40, 65, 50, 80, 55, 90, 70].map((h, i) => (
                <motion.div
                  key={i}
                  className="flex-1 rounded-t bg-primary/70"
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ duration: 0.8, delay: 0.6 + i * 0.06, ease: 'easeOut' }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
