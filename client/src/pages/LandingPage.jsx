import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Columns3,
  Cpu,
  LineChart,
  Moon,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { NeonBitLogo } from '../components/brand/NeonBitLogo';
import { AnimeProgressRing } from '../components/ui/AnimeProgressRing';
import { AnimeSignalWave } from '../components/ui/AnimeSignalWave';
import BlurText from '../components/reactbits/BlurText';
import BorderGlow from '../components/reactbits/BorderGlow';
import DecryptedText from '../components/reactbits/DecryptedText';
import GradientText from '../components/reactbits/GradientText';
import ShinyText from '../components/reactbits/ShinyText';
import Magnet from '../components/reactbits/Magnet';
import Noise from '../components/reactbits/Noise';
import SpotlightCard from '../components/reactbits/SpotlightCard';
import ClickSpark from '../components/reactbits/ClickSpark';
import { AnimatedBackground } from '../components/motion-primitives/AnimatedBackground';
import { BorderTrail } from '../components/motion-primitives/BorderTrail';
import { GlowEffect } from '../components/motion-primitives/GlowEffect';
import { Magnetic } from '../components/motion-primitives/Magnetic';
import { SlidingNumber } from '../components/motion-primitives/SlidingNumber';
import { TextEffect } from '../components/motion-primitives/TextEffect';
import { TextScramble } from '../components/motion-primitives/TextScramble';
import { TransitionPanel } from '../components/motion-primitives/TransitionPanel';

const DEMO_PREVIEW_TASKS = [
  {
    id: 1,
    title: 'Calibrate spring physics on Kanban transitions',
    tag: 'MOTION',
    priority: 'Urgent',
    color: '#FF796C',
    done: true,
  },
  {
    id: 2,
    title: 'Sync MySQL telemetry stream to Recharts',
    tag: 'DATA',
    priority: 'High',
    color: '#C5FF4A',
    done: true,
  },
  {
    id: 3,
    title: 'Design temporal monthly & weekly calendar matrix',
    tag: 'UI ARCH',
    priority: 'Medium',
    color: '#A78BFA',
    done: false,
  },
  {
    id: 4,
    title: 'Deploy JWT session rotation & profile settings',
    tag: 'AUTH',
    priority: 'High',
    color: '#C5FF4A',
    done: false,
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sandboxTasks, setSandboxTasks] = useState(DEMO_PREVIEW_TASKS);
  const [previewMode, setPreviewMode] = useState('queue');

  const doneCount = useMemo(() => sandboxTasks.filter((t) => t.done).length, [sandboxTasks]);
  const completionPct = Math.round((doneCount / sandboxTasks.length) * 100);

  const toggleSandboxTask = (id) => {
    setSandboxTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const previewIndex = previewMode === 'queue' ? 0 : previewMode === 'kanban' ? 1 : 2;

  return (
    <ClickSpark
      sparkColor={['#C5FF4A', '#A78BFA', '#FF796C']}
      sparkSize={12}
      sparkRadius={26}
      sparkCount={8}
      className="min-h-screen"
    >
      <div className="relative min-h-screen overflow-x-clip bg-arch-grid">
        <Noise opacity={theme === 'dark' ? 0.06 : 0.035} fps={10} fixed />

        {/* Ambient subtle gradient fields */}
        <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div
            className="animate-ambient-drift absolute -top-40 -left-24 h-[520px] w-[520px] rounded-full opacity-20 blur-[120px]"
            style={{ background: 'radial-gradient(circle, #C5FF4A 0%, transparent 70%)' }}
          />
          <div
            className="animate-ambient-drift absolute top-1/3 -right-32 h-[540px] w-[540px] rounded-full opacity-20 blur-[130px]"
            style={{ background: 'radial-gradient(circle, #A78BFA 0%, transparent 70%)', animationDelay: '-6s' }}
          />
        </div>

        {/* Architectural Header */}
        <header
          className="sticky top-0 z-30 border-b backdrop-blur-xl"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-glass)',
          }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <Link to="/" className="focus:outline-none">
              <NeonBitLogo size="md" />
            </Link>

            <div className="hidden items-center gap-3 md:flex">
              <span
                className="h-2 w-2 rounded-full bg-[#C5FF4A]"
                style={{ boxShadow: '0 0 10px #C5FF4A' }}
              />
              <TextScramble
                as="span"
                className="font-mono-tech text-[11px] tracking-[0.22em] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                NODE // EXPRESS + MYSQL // READY
              </TextScramble>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                className="border p-2.5 transition hover:border-[#C5FF4A]"
                style={{ borderColor: 'var(--border-hairline)' }}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {isAuthenticated ? (
                <Magnetic intensity={0.35}>
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-2 bg-[#C5FF4A] px-5 py-2.5 text-sm font-bold text-[#101014] transition hover:brightness-105"
                  >
                    Enter Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Magnetic>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="border px-4 py-2 text-sm font-medium transition hover:border-[#C5FF4A]"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    Sign In
                  </Link>
                  <Magnetic intensity={0.35}>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 bg-[#C5FF4A] px-4 py-2 text-sm font-bold text-[#101014] transition hover:brightness-105 sm:px-5"
                    >
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Magnetic>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="mx-auto max-w-7xl px-5 pt-12 pb-20 sm:px-8 lg:pt-16">
          <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Expressive Typography Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              <div
                className="mb-6 inline-flex items-center gap-2.5 border px-3.5 py-1.5"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-secondary)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C5FF4A]" />
                <DecryptedText
                  text="EXPERIMENTAL TASK ARCHITECTURE // V2.6"
                  animateOn="view"
                  sequential
                  speed={32}
                  className="font-mono-tech text-[11px] tracking-[0.2em]"
                  parentClassName="font-mono-tech text-[11px] tracking-[0.2em]"
                />
              </div>

              <h1 className="font-display text-4xl leading-[0.98] font-bold tracking-tight sm:text-6xl xl:text-[4.4rem]">
                <BlurText
                  text="Orchestrate"
                  delay={80}
                  animateBy="words"
                  direction="bottom"
                  className="inline-flex"
                />{' '}
                <span className="font-editorial italic font-normal text-[#A78BFA]">kinetic</span>
                <br />
                <BlurText
                  text="momentum, not clutter."
                  delay={100}
                  animateBy="words"
                  direction="bottom"
                  className="inline-flex"
                />
              </h1>

              <div className="mt-6 max-w-xl">
                <TextEffect
                  per="word"
                  preset="fade-in-blur"
                  delay={0.08}
                  speedReveal={2.4}
                  speedSegment={1.8}
                  className="text-base leading-relaxed sm:text-lg"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Neon.bit replaces sterile enterprise checklists with an ultra-responsive command
                  surface—combining tactile Kanban physics, temporal calendar mapping, and live
                  MySQL-backed velocity analytics.
                </TextEffect>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Magnet padding={60} magnetStrength={2.5}>
                  <Link
                    to={isAuthenticated ? '/app' : '/register'}
                    className="group inline-flex items-center gap-3 bg-[#C5FF4A] px-7 py-4 text-sm font-bold tracking-wide text-[#101014] transition hover:shadow-[0_0_32px_rgba(197,255,74,0.35)]"
                  >
                    {isAuthenticated ? 'Open Command Deck' : 'Get Started Free'}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Magnet>

                <Magnetic intensity={0.3}>
                  <a
                    href="#architecture"
                    className="inline-flex items-center gap-2 border px-6 py-4 text-sm font-semibold transition hover:border-[#A78BFA]"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-secondary)',
                    }}
                  >
                    Explore Features
                  </a>
                </Magnetic>

                {!isAuthenticated && (
                  <Link
                    to="/login?demo=1"
                    className="font-mono-tech inline-flex items-center gap-1.5 px-2 py-2 text-xs tracking-wider uppercase underline-offset-4 transition hover:underline"
                    style={{ color: 'var(--accent-lime-text)' }}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    Demo Access
                  </Link>
                )}
              </div>

              {/* Architectural Telemetry Strip */}
              <div
                className="mt-12 grid grid-cols-3 border-t pt-6"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div>
                  <div className="font-mono-tech text-[11px] tracking-[0.18em] uppercase" style={{ color: 'var(--text-muted)' }}>
                    PERSISTENCE
                  </div>
                  <div className="font-display mt-1 text-xl font-bold sm:text-2xl">
                    <ShinyText
                      text="MySQL ACID"
                      color={theme === 'dark' ? '#F5F1E8' : '#101014'}
                      shineColor="#C5FF4A"
                      speed={3.2}
                    />
                  </div>
                </div>
                <div>
                  <div className="font-mono-tech text-[11px] tracking-[0.18em] uppercase" style={{ color: 'var(--text-muted)' }}>
                    MOTION ENGINE
                  </div>
                  <div className="font-display mt-1 text-xl font-bold sm:text-2xl">4-Layer Sync</div>
                </div>
                <div>
                  <div className="font-mono-tech text-[11px] tracking-[0.18em] uppercase" style={{ color: 'var(--text-muted)' }}>
                    WORKSPACE MODES
                  </div>
                  <div className="font-display mt-1 text-xl font-bold sm:text-2xl">Grid · Board · Cal</div>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Task Sandbox */}
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="relative">
                <GlowEffect
                  colors={['#C5FF4A', '#A78BFA', '#FF796C', '#C5FF4A']}
                  mode="colorShift"
                  blur="strong"
                  scale={0.96}
                  className="opacity-20"
                />
                <SpotlightCard
                  theme={theme}
                  spotlightColor="#C5FF4A"
                  intensity={0.14}
                  borderGlow={0.7}
                  className="rounded-none! border! p-0!"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <BorderTrail
                    size={90}
                    className="bg-gradient-to-r from-[#C5FF4A] via-[#A78BFA] to-[#FF796C]"
                    transition={{ repeat: Infinity, duration: 7, ease: 'linear' }}
                  />

                  <div className="relative z-10 p-5 sm:p-6">
                    <div
                      className="mb-5 flex items-center justify-between border-b pb-4"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div>
                        <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#C5FF4A]">
                          INTERACTIVE PREVIEW
                        </span>
                        <h2 className="font-display text-lg font-bold">Live Command Sandbox</h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <AnimeProgressRing percentage={completionPct} size={68} strokeWidth={5} label="DONE" />
                      </div>
                    </div>

                    {/* Interactive Mode Switcher using Motion Primitives AnimatedBackground */}
                    <div
                      className="mb-4 grid grid-cols-3 border p-1"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: 'var(--bg-primary)',
                      }}
                    >
                      <AnimatedBackground
                        defaultValue={previewMode}
                        onValueChange={(v) => v && setPreviewMode(v)}
                        className="border border-[#C5FF4A]/45 bg-[#C5FF4A]/15"
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
                      >
                        <button
                          type="button"
                          data-id="queue"
                          className="font-mono-tech w-full py-1.5 text-center text-[11px] font-medium"
                        >
                          01 QUEUE
                        </button>
                        <button
                          type="button"
                          data-id="kanban"
                          className="font-mono-tech w-full py-1.5 text-center text-[11px] font-medium"
                        >
                          02 LANES
                        </button>
                        <button
                          type="button"
                          data-id="metrics"
                          className="font-mono-tech w-full py-1.5 text-center text-[11px] font-medium"
                        >
                          03 PULSE
                        </button>
                      </AnimatedBackground>
                    </div>

                    <TransitionPanel
                      activeIndex={previewIndex}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      variants={{
                        enter: { opacity: 0, y: 8 },
                        center: { opacity: 1, y: 0 },
                        exit: { opacity: 0, y: -8 },
                      }}
                    >
                      {/* Tab 1: Interactive Clickable Queue */}
                      <div className="space-y-2.5">
                        <p className="font-mono-tech text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Click any directive below to test live state transitions:
                        </p>
                        {sandboxTasks.map((item) => (
                          <motion.button
                            key={item.id}
                            type="button"
                            layout
                            onClick={() => toggleSandboxTask(item.id)}
                            whileTap={{ scale: 0.985 }}
                            className="flex w-full items-center justify-between gap-3 border p-3.5 text-left transition hover:border-[#C5FF4A]/60"
                            style={{
                              borderColor: item.done ? 'rgba(197,255,74,0.35)' : 'var(--border-hairline)',
                              backgroundColor: 'var(--bg-primary)',
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center border transition"
                                style={{
                                  borderColor: item.done ? '#C5FF4A' : 'var(--border-strong)',
                                  backgroundColor: item.done ? '#C5FF4A' : 'transparent',
                                  color: '#101014',
                                }}
                              >
                                {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                              </span>
                              <div>
                                <p
                                  className={`text-sm font-medium ${item.done ? 'line-through opacity-60' : ''}`}
                                >
                                  {item.title}
                                </p>
                                <span
                                  className="font-mono-tech text-[10px]"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {item.tag}
                                </span>
                              </div>
                            </div>
                            <span
                              className="font-mono-tech shrink-0 border px-2 py-0.5 text-[10px] uppercase"
                              style={{ borderColor: item.color, color: item.color }}
                            >
                              {item.priority}
                            </span>
                          </motion.button>
                        ))}
                      </div>

                      {/* Tab 2: Mini Kanban Summary */}
                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { label: 'TO DO', count: sandboxTasks.filter((t) => !t.done).length, accent: '#9999A8' },
                          { label: 'ACTIVE', count: 1, accent: '#A78BFA' },
                          { label: 'DONE', count: doneCount, accent: '#C5FF4A' },
                        ].map((col) => (
                          <div
                            key={col.label}
                            className="border p-3"
                            style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                          >
                            <div className="font-mono-tech text-[10px]" style={{ color: col.accent }}>
                              {col.label}
                            </div>
                            <div className="font-display mt-2 text-2xl font-bold">
                              <SlidingNumber value={col.count} />
                            </div>
                            <div className="mt-3 h-1 w-full" style={{ backgroundColor: 'var(--border-hairline)' }}>
                              <div
                                className="h-full transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, col.count * 30)}%`,
                                  backgroundColor: col.accent,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tab 3: Live Velocity Telemetry */}
                      <div
                        className="space-y-4 border p-4"
                        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech text-xs" style={{ color: 'var(--text-muted)' }}>
                            COMPLETION RATE
                          </span>
                          <span className="font-display text-2xl font-bold text-[#C5FF4A]">
                            <SlidingNumber value={completionPct} />%
                          </span>
                        </div>
                        <div className="flex h-20 items-end gap-2">
                          {[42, 68, 55, 84, 72, 92, completionPct].map((val, idx) => (
                            <motion.div
                              key={idx}
                              initial={{ scaleY: 0 }}
                              animate={{ scaleY: 1 }}
                              transition={{ delay: idx * 0.05 }}
                              className="flex-1 origin-bottom"
                              style={{
                                height: `${Math.max(12, val)}%`,
                                backgroundColor: idx === 6 ? '#C5FF4A' : 'rgba(167, 139, 250, 0.55)',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </TransitionPanel>

                    <div
                      className="font-mono-tech mt-5 flex items-center justify-between border-t pt-3.5 text-[11px]"
                      style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
                    >
                      <span>
                        COMPLETED: <strong className="text-[#C5FF4A]">{doneCount}</strong> / {sandboxTasks.length}
                      </span>
                      <span>JWT + MYSQL READY</span>
                    </div>
                  </div>
                </SpotlightCard>
              </div>
            </motion.div>
          </div>

          {/* Section 02: Asymmetric Feature Architecture */}
          <section id="architecture" className="mt-24 border-t pt-16" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="font-mono-tech text-xs tracking-[0.24em] uppercase text-[#A78BFA]">
                  02 // SYSTEM CAPABILITIES
                </p>
                <h2 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
                  Built like a creative studio,
                  <br />
                  <span className="font-editorial italic font-normal text-[#C5FF4A]">
                    engineered
                  </span>{' '}
                  for daily execution.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Every action—creating directives, dragging across Kanban columns, scheduling
                calendar deadlines, or filtering telemetry—persists immediately in MySQL.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5 }}
                className="md:col-span-7"
              >
                <SpotlightCard
                  theme={theme}
                  spotlightColor="#C5FF4A"
                  className="h-full rounded-none! border! p-7!"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs text-[#C5FF4A]">01 // KANBAN MATRIX</span>
                    <Columns3 className="h-5 w-5 text-[#C5FF4A]" />
                  </div>
                  <h3 className="font-display mt-5 text-2xl font-bold">
                    Spatial Drag-and-Drop Lanes
                  </h3>
                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Move cards across To Do, In Progress, and Completed with Motion layout
                    animations, automatic completion timestamps, and touch-friendly lane controls.
                  </p>
                </SpotlightCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="md:col-span-5"
              >
                <SpotlightCard
                  theme={theme}
                  spotlightColor="#A78BFA"
                  className="h-full rounded-none! border! p-7!"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs text-[#A78BFA]">02 // TEMPORAL GRID</span>
                    <CalendarDays className="h-5 w-5 text-[#A78BFA]" />
                  </div>
                  <h3 className="font-display mt-5 text-2xl font-bold">
                    Interactive Monthly & Weekly Calendar
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Inspect color-coded deadlines and initialize new tasks directly from any date cell.
                  </p>
                </SpotlightCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: 0.14 }}
                className="md:col-span-5"
              >
                <SpotlightCard
                  theme={theme}
                  spotlightColor="#FF796C"
                  className="h-full rounded-none! border! p-7!"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs text-[#FF796C]">03 // REAL TELEMETRY</span>
                    <LineChart className="h-5 w-5 text-[#FF796C]" />
                  </div>
                  <h3 className="font-display mt-5 text-2xl font-bold">
                    Database-Backed Velocity Charts
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Weekly completion trends, priority distribution, and immutable activity logs
                    computed directly from SQL queries.
                  </p>
                </SpotlightCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="md:col-span-7"
              >
                <SpotlightCard
                  theme={theme}
                  spotlightColor={theme === 'dark' ? '#F5F1E8' : '#101014'}
                  className="h-full rounded-none! border! p-7!"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-xs" style={{ color: 'var(--text-muted)' }}>
                      04 // ZERO-FRICTION SECURITY
                    </span>
                    <Cpu className="h-5 w-5 text-[#C5FF4A]" />
                  </div>
                  <h3 className="font-display mt-5 text-2xl font-bold">
                    Isolated JWT Workspaces & Custom Taxonomies
                  </h3>
                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    bcrypt credential hashing, per-user SQL ownership isolation, custom colored
                    categories, dark/light editorial themes, and instant search & multi-axis sorting.
                  </p>
                </SpotlightCard>
              </motion.div>
            </div>
          </section>

          {/* Bottom Editorial CTA */}
          <section className="mt-20">
            <BorderGlow
              backgroundColor={theme === 'dark' ? '#191922' : '#EBE5D8'}
              borderRadius={0}
              colors={['#C5FF4A', '#A78BFA', '#FF796C']}
              glowColor="82 100 65"
              glowIntensity={0.85}
              className="p-8 sm:p-12"
            >
              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div>
                  <div className="mb-3 flex items-center gap-4">
                    <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#C5FF4A]">
                      READY FOR LIFTOFF
                    </p>
                    <AnimeSignalWave bars={20} className="hidden sm:flex" />
                  </div>
                  <h2 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
                    Launch your{' '}
                    <GradientText
                      colors={['#C5FF4A', '#A78BFA', '#FF796C']}
                      animationSpeed={5}
                      className="font-editorial italic font-normal"
                    >
                      Neon.bit
                    </GradientText>{' '}
                    workspace now.
                  </h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Magnetic intensity={0.35}>
                    <Link
                      to={isAuthenticated ? '/app' : '/register'}
                      className="inline-flex items-center gap-2 bg-[#C5FF4A] px-7 py-3.5 text-sm font-bold text-[#101014] transition hover:brightness-105"
                    >
                      {isAuthenticated ? 'Go to Workspace' : 'Create Account'}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Magnetic>
                  {!isAuthenticated && (
                    <Link
                      to="/login"
                      className="border px-6 py-3.5 text-sm font-semibold transition hover:border-[#C5FF4A]"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      Sign In
                    </Link>
                  )}
                </div>
              </div>
            </BorderGlow>
          </section>
        </main>
      </div>
    </ClickSpark>
  );
}
