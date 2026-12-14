import { useEffect, useRef } from 'react';
import { animate, createScope, createTimeline, stagger } from 'animejs';

export function NeonBitLogo({ size = 'md', showWordmark = true, className = '' }) {
  const root = useRef(null);
  const scope = useRef(null);

  const dims =
    size === 'lg'
      ? { box: 'h-11 w-11', text: 'text-2xl', tag: 'text-[10px]' }
      : size === 'sm'
        ? { box: 'h-7 w-7', text: 'text-base', tag: 'text-[9px]' }
        : { box: 'h-9 w-9', text: 'text-xl', tag: 'text-[10px]' };

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || !root.current) return undefined;

    scope.current = createScope({ root }).add((self) => {
      const tl = createTimeline({
        defaults: { ease: 'outExpo' },
      });

      tl.add('.nb-frame', {
        strokeDashoffset: [140, 0],
        opacity: [0.2, 1],
        duration: 750,
      })
        .add(
          '.nb-bolt',
          {
            strokeDashoffset: [100, 0],
            opacity: [0, 1],
            duration: 550,
          },
          '-=420'
        )
        .add(
          '.nb-node',
          {
            scale: [0, 1.25, 1],
            opacity: [0, 1],
            delay: stagger(90),
            duration: 450,
          },
          '-=350'
        );

      self.add('pulse', () => {
        animate('.nb-node', {
          scale: [1, 1.35, 1],
          delay: stagger(60),
          duration: 420,
          ease: 'outBack',
        });
        animate('.nb-bolt', {
          strokeDashoffset: [100, 0],
          duration: 500,
          ease: 'outExpo',
        });
      });
    });

    return () => scope.current?.revert();
  }, []);

  const handleMouseEnter = () => {
    scope.current?.methods?.pulse?.();
  };

  return (
    <div
      ref={root}
      onMouseEnter={handleMouseEnter}
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
    >
      <div className={`relative flex items-center justify-center ${dims.box}`}>
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full overflow-visible">
          <path
            className="nb-frame"
            pathLength="140"
            strokeDasharray="140"
            d="M7 3H28L37 12V33C37 35.2 35.2 37 33 37H7C4.8 37 3 35.2 3 33V7C3 4.8 4.8 3 7 3Z"
            stroke="var(--text-primary)"
            strokeWidth="1.6"
          />
          <path
            className="nb-bolt"
            pathLength="100"
            strokeDasharray="100"
            d="M12 28V12L25 28V12"
            stroke="#C5FF4A"
            strokeWidth="2.4"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <circle
            className="nb-node"
            cx="30"
            cy="10"
            r="2.6"
            fill="#C5FF4A"
            style={{ transformOrigin: '30px 10px' }}
          />
          <circle
            className="nb-node"
            cx="12"
            cy="28"
            r="2"
            fill="#A78BFA"
            style={{ transformOrigin: '12px 28px' }}
          />
          <circle
            className="nb-node"
            cx="25"
            cy="12"
            r="2"
            fill="#FF796C"
            style={{ transformOrigin: '25px 12px' }}
          />
        </svg>
      </div>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-tight ${dims.text}`}
            style={{ color: 'var(--text-primary)' }}
          >
            Neon<span className="text-[#C5FF4A] [data-theme=light]:text-[#4A7300]">.</span>
            <span className="font-mono-tech font-medium" style={{ color: 'var(--accent-lime-text)' }}>
              bit
            </span>
          </span>
        </div>
      )}
    </div>
  );
}
