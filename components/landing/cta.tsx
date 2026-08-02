'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from './reveal';
import type { SiteUser } from './navbar';

export function Cta({ user }: { user: SiteUser }) {
  const reduce = useReducedMotion();
  return (
    <section id="cta" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-primary/20 via-card to-primary/10 px-6 py-16 text-center backdrop-blur-xl">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <h2 className="relative text-3xl font-bold tracking-tight sm:text-4xl">
            几分钟内，开启你的班级工作台
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-muted-foreground">
            免费、开源、可私有部署。无需信用卡，立即创建第一个班级。
          </p>
          <motion.div
            className="relative mt-9 flex justify-center"
            whileHover={{ scale: reduce ? 1 : 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button asChild size="lg" className="group">
              <Link href={user ? '/class' : '/login'}>
                {user ? '进入控制台' : '免费开始'}
                <ArrowRight className="transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </Reveal>
    </section>
  );
}
