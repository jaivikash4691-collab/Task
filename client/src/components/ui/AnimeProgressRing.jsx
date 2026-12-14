import { useEffect, useRef } from 'react';
import { animate, createScope } from 'animejs';

export function AnimeProgressRing({
  percentage = 0,
  size = 132,
  strokeWidth = 8,
  color = '#C5FF4A',
  label = 'SYNCED',
}) {
  const root = useRef(null);
  const scope = useRef(null);
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percentage) || 0)));

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!root.current) return undefined;

    if (reduced) {
      const circle = root.current.querySelector('.nb-ring-progress');
      if (circle) circle.style.strokeDashoffset = String(targetOffset);
      return undefined;
    }

    scope.current = createScope({ root }).add(() => {
      animate('.nb-ring-progress', {
        strokeDashoffset: [circumference, targetOffset],
        duration: 900,
        ease: 'outExpo',
      });
      animate('.nb-ring-marker', {
        rotate: [0, (clamped / 100) * 360],
        duration: 900,
        ease: 'outExpo',
      });
    });

    return () => scope.current?.revert();
  }, [clamped, circumference, targetOffset]);

  return (
    <div
      ref={root}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth={strokeWidth}
        />
        <circle
          className="nb-ring-progress"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
        />
      </svg>
      <div className="nb-ring-marker pointer-events-none absolute inset-0 flex items-start justify-center">
        <span
          className="mt-0.5 h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}` }}
        />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {clamped}%
        </span>
        <span className="font-mono-tech text-[10px] tracking-[0.2em]" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
      </div>
    </div>
  );
}
