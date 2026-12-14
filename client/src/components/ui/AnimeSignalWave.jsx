import { useEffect, useRef } from 'react';
import { animate, createScope, stagger } from 'animejs';

export function AnimeSignalWave({ bars = 28, className = '' }) {
  const root = useRef(null);
  const scope = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || !root.current) return undefined;

    scope.current = createScope({ root }).add(() => {
      animate('.nb-wave-bar', {
        scaleY: [
          { to: 1, ease: 'outSine', duration: 500 },
          { to: 0.25, ease: 'inOutSine', duration: 650 },
        ],
        opacity: [0.35, 0.95, 0.35],
        delay: stagger(45, { from: 'center' }),
        loop: true,
      });
    });

    return () => scope.current?.revert();
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`flex h-7 items-center gap-1 ${className}`}
    >
      {Array.from({ length: bars }, (_, idx) => {
        const isLime = idx % 5 === 0;
        const isLav = idx % 7 === 0;
        return (
          <span
            key={idx}
            className="nb-wave-bar h-full w-[3px] origin-bottom"
            style={{
              backgroundColor: isLime ? '#C5FF4A' : isLav ? '#A78BFA' : 'var(--border-strong)',
              transform: 'scaleY(0.4)',
            }}
          />
        );
      })}
    </div>
  );
}
