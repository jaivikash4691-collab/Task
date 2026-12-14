import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { animate, createScope, stagger } from 'animejs';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { NeonBitLogo } from '../brand/NeonBitLogo';
import DecryptedText from '../reactbits/DecryptedText';
import Noise from '../reactbits/Noise';

export function AuthShell({ children, headline, subtitle, mode = 'login' }) {
  const { theme, toggleTheme } = useTheme();
  const svgRoot = useRef(null);
  const scopeRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced || !svgRoot.current) return undefined;

    scopeRef.current = createScope({ root: svgRoot }).add(() => {
      animate('.auth-orbit', {
        rotate: [0, 360],
        duration: 28000,
        loop: true,
        ease: 'linear',
      });
      animate('.auth-pulse', {
        scale: [0.85, 1.2, 0.85],
        opacity: [0.5, 1, 0.5],
        delay: stagger(300),
        duration: 2600,
        loop: true,
        ease: 'inOutSine',
      });
    });

    return () => scopeRef.current?.revert();
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-arch-grid">
      <Noise opacity={theme === 'dark' ? 0.055 : 0.03} fps={10} fixed />

      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-12">
        {/* Left Experimental Showcase */}
        <div
          className="relative hidden flex-col justify-between border-r p-10 lg:col-span-6 lg:flex"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="flex items-center justify-between">
            <Link to="/">
              <NeonBitLogo size="md" />
            </Link>
            <Link
              to="/"
              className="font-mono-tech inline-flex items-center gap-2 text-xs tracking-wider uppercase opacity-75 transition hover:opacity-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Overview
            </Link>
          </div>

          <div ref={svgRoot} className="relative my-8 flex items-center justify-center py-8">
            <svg viewBox="0 0 320 320" className="h-72 w-72 overflow-visible">
              <circle
                cx="160"
                cy="160"
                r="130"
                fill="none"
                stroke="var(--border-hairline)"
                strokeDasharray="6 6"
              />
              <g className="auth-orbit" style={{ transformOrigin: '160px 160px' }}>
                <circle
                  cx="160"
                  cy="160"
                  r="98"
                  fill="none"
                  stroke="#A78BFA"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="48 22"
                />
                <circle cx="258" cy="160" r="5" fill="#C5FF4A" />
                <circle cx="62" cy="160" r="4" fill="#FF796C" />
              </g>
              <rect
                x="110"
                y="110"
                width="100"
                height="100"
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
                transform="rotate(45 160 160)"
              />
              <circle
                className="auth-pulse"
                cx="160"
                cy="160"
                r="22"
                fill="rgba(197,255,74,0.18)"
                stroke="#C5FF4A"
                strokeWidth="1.5"
                style={{ transformOrigin: '160px 160px' }}
              />
              <circle
                className="auth-pulse"
                cx="160"
                cy="160"
                r="6"
                fill="#C5FF4A"
                style={{ transformOrigin: '160px 160px' }}
              />
            </svg>
          </div>

          <div>
            <DecryptedText
              text={
                mode === 'login'
                  ? 'ENCRYPTED JWT SESSION // AUTH GATEWAY'
                  : 'PROVISIONING ISOLATED MYSQL WORKSPACE'
              }
              animateOn="view"
              sequential
              speed={28}
              className="font-mono-tech text-[11px] tracking-[0.22em] text-[#C5FF4A]"
              parentClassName="font-mono-tech text-[11px] tracking-[0.22em] text-[#C5FF4A]"
            />
            <blockquote className="font-editorial mt-3 text-2xl italic leading-snug">
              “Clarity is engineered—every priority, deadline, and velocity arc aligned in one
              tactile instrument.”
            </blockquote>
          </div>
        </div>

        {/* Right Auth Form Column */}
        <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 lg:p-14">
          <div className="flex items-center justify-between lg:justify-end">
            <Link to="/" className="lg:hidden">
              <NeonBitLogo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="font-mono-tech border px-3 py-2 text-[11px] uppercase lg:hidden"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                Home
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="border p-2.5 transition hover:border-[#C5FF4A]"
                style={{ borderColor: 'var(--border-hairline)' }}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="mx-auto my-8 w-full max-w-md">
            <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#A78BFA]">
              {mode === 'login' ? '01 // AUTHENTICATION' : '01 // ONBOARDING'}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {headline}
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </p>

            <div className="mt-8">{children}</div>
          </div>

          <div
            className="font-mono-tech flex items-center justify-between border-t pt-4 text-[11px]"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
          >
            <span>NEON.BIT // WORKSPACE</span>
            <span>BCRYPT + JWT PROTECTED</span>
          </div>
        </div>
      </div>
    </div>
  );
}
