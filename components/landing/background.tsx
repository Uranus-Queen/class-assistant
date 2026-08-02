'use client';

import { useEffect, useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

type ShapeType = 'circle' | 'square' | 'triangle' | 'ring' | 'blob';

const shapes: { type: ShapeType; className: string; duration: number }[] = [
  { type: 'circle', className: 'left-[6%] top-[20%] h-24 w-24', duration: 9 },
  { type: 'square', className: 'right-[10%] top-[14%] h-20 w-20', duration: 11 },
  { type: 'triangle', className: 'left-[14%] bottom-[12%] h-20 w-20', duration: 13 },
  { type: 'blob', className: 'right-[14%] bottom-[16%] h-28 w-28', duration: 15 },
  { type: 'ring', className: 'left-[48%] top-[8%] h-16 w-16', duration: 10 },
];

function Shape({ type, className, duration }: { type: ShapeType; className: string; duration: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`absolute ${className} text-primary/20`}
      animate={reduce ? undefined : { y: [0, -18, 0], rotate: [0, 14, 0] }}
      transition={{ duration, repeat: Infinity, ease: 'easeInOut' }}
    >
      {type === 'circle' && (
        <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="2" />
      )}
      {type === 'square' && (
        <rect x="14" y="14" width="72" height="72" rx="12" stroke="currentColor" strokeWidth="2" />
      )}
      {type === 'triangle' && (
        <path d="M50 12 L88 82 L12 82 Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      )}
      {type === 'ring' && (
        <>
          <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="2" />
          <circle cx="50" cy="50" r="22" stroke="currentColor" strokeWidth="2" opacity="0.5" />
        </>
      )}
      {type === 'blob' && (
        <path
          d="M50 8 C72 8 92 26 92 50 C92 74 72 92 50 92 C28 92 8 74 8 50 C8 26 28 8 50 8 Z"
          stroke="currentColor"
          strokeWidth="2"
        />
      )}
    </motion.svg>
  );
}

export function AnimatedBackground() {
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 120, damping: 22, mass: 0.4 });
  const y = useSpring(my, { stiffness: 120, damping: 22, mass: 0.4 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: MouseEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      mx.set(e.clientX - r.left);
      my.set(e.clientY - r.top);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [reduce, mx, my]);

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* 渐变网格动画 (SVG) */}
      <svg
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
            <path d="M56 0 L0 0 0 56" fill="none" stroke="var(--border)" strokeWidth="1" />
          </pattern>
          <radialGradient id="gridFade" cx="50%" cy="36%" r="78%">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="gridMask">
            <rect width="100%" height="100%" fill="url(#gridFade)" />
          </mask>
        </defs>
        <g mask="url(#gridMask)">
          <rect x="-56" y="-56" width="200%" height="200%" fill="url(#grid)">
            <animateTransform
              attributeName="transform"
              type="translate"
              from="0 0"
              to="56 56"
              dur="10s"
              repeatCount="indefinite"
            />
          </rect>
        </g>
      </svg>

      {/* 渐变氛围光 */}
      <div className="absolute -top-40 left-1/2 h-[42rem] w-[42rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[120px]" />

      {/* 浮动几何图形 */}
      {shapes.map((s, i) => (
        <Shape key={i} {...s} />
      ))}

      {/* 鼠标跟随光晕 */}
      {!reduce && (
        <motion.div
          style={{ x, y }}
          className="absolute left-0 top-0 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/25 blur-[80px]"
        />
      )}
    </div>
  );
}
