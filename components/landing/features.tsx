'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, FileText, FolderOpen, Vote, Bell, type LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Reveal, RevealGroup, RevealItem } from './reveal';

type Feature = { icon: LucideIcon; title: string; desc: string };

const features: Feature[] = [
  { icon: BookOpen, title: '班级管理', desc: '创建或凭邀请码加入班级，清晰管理成员与角色。' },
  { icon: FileText, title: '作业收发', desc: '一键发布作业，学生在线提交，进度实时可见。' },
  { icon: FolderOpen, title: '资料共享', desc: '文件夹式资料库，课件与文档集中沉淀。' },
  { icon: Vote, title: '民主投票', desc: '发起投票与选项统计，结果以图表直观呈现。' },
  { icon: Bell, title: '通知公告', desc: '班级公告一键触达，已读状态一目了然。' },
];

function WorkflowDiagram() {
  const reduce = useReducedMotion();
  const nodes = [120, 320, 520, 720, 880];
  const path =
    'M 120 60 C 220 60, 220 60, 320 60 S 420 60, 520 60 S 620 60, 720 60 S 820 60, 880 60';

  return (
    <svg viewBox="0 0 1000 120" className="h-24 w-full" fill="none" aria-hidden="true">
      <motion.path
        d={path}
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 1.4, ease: 'easeInOut' }}
      />
      {nodes.map((cx, i) => (
        <motion.g
          key={cx}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.5 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.4, delay: 0.3 + i * 0.22 }}
          style={{ transformOrigin: `${cx}px 60px` }}
        >
          <circle cx={cx} cy="60" r="14" fill="var(--background)" stroke="var(--primary)" strokeWidth="2.5" />
          <circle cx={cx} cy="60" r="5" fill="var(--primary)" />
        </motion.g>
      ))}
    </svg>
  );
}

export function Features() {
  const reduce = useReducedMotion();
  return (
    <section id="features" className="relative mx-auto max-w-6xl px-5 py-24">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">一个工作台，覆盖全部班级场景</h2>
        <p className="mt-4 text-muted-foreground">
          从建班到通知，五大模块无缝衔接。下面这条流程，正是你日常的协作动线。
        </p>
      </Reveal>

      <Reveal className="mx-auto mt-10 max-w-3xl">
        <WorkflowDiagram />
      </Reveal>

      <RevealGroup className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <RevealItem key={f.title}>
              <Card className="group h-full transition-colors duration-300 hover:border-primary/60">
                <CardHeader>
                  <motion.div
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary"
                    whileHover={reduce ? undefined : { scale: 1.12, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  >
                    <Icon className="h-6 w-6" />
                  </motion.div>
                  <CardTitle className="mt-4 text-lg">{f.title}</CardTitle>
                  <CardDescription>{f.desc}</CardDescription>
                </CardHeader>
              </Card>
            </RevealItem>
          );
        })}
      </RevealGroup>
    </section>
  );
}
