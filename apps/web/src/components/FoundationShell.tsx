import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Activity,
  Cpu,
  Database,
  Layers,
  Mic,
  Radio,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { PORTFOLIO_CONTENT, PORTFOLIO_SECTIONS } from '../data/portfolioData';
import { AVATAR_CONFIG } from '../scene/avatar/types';
import {
  usePortfolioStore,
  type AssistantState,
  type QualityTier,
} from '../store/usePortfolioStore';

const ASSISTANT_STATES: readonly {
  id: AssistantState;
  label: string;
  description: string;
  accentClass: string;
  dotClass: string;
}[] = [
  {
    id: 'idle',
    label: 'Idle',
    description: 'Calm midnight-cyan liquid flow',
    accentClass: 'border-cyan-400/50 bg-cyan-400/12 text-cyan-200',
    dotClass: 'bg-cyan-400 shadow-[0_0_12px_#22d3ee]',
  },
  {
    id: 'listening',
    label: 'Listening',
    description: 'Focused luminous cyan ring',
    accentClass: 'border-sky-400/55 bg-sky-400/14 text-sky-100',
    dotClass: 'bg-sky-300 shadow-[0_0_14px_#38bdf8]',
  },
  {
    id: 'thinking',
    label: 'Thinking',
    description: 'Elevated neural-violet turbulence',
    accentClass: 'border-violet-400/55 bg-violet-400/14 text-violet-100',
    dotClass: 'bg-violet-400 shadow-[0_0_14px_#a78bfa]',
  },
  {
    id: 'speaking',
    label: 'Speaking',
    description: 'Audio-reactive cyan & subtle pink pulse',
    accentClass: 'border-pink-400/50 bg-pink-400/12 text-pink-100',
    dotClass: 'bg-pink-400 shadow-[0_0_14px_#f472b6]',
  },
];

const QUALITY_TIERS: readonly { id: QualityTier; label: string }[] = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'eco', label: 'Eco' },
];

export function FoundationShell() {
  const assistantState = usePortfolioStore((s) => s.assistantState);
  const setAssistantState = usePortfolioStore((s) => s.setAssistantState);
  const qualityTier = usePortfolioStore((s) => s.qualityTier);
  const setQualityTier = usePortfolioStore((s) => s.setQualityTier);
  const reducedMotion = usePortfolioStore((s) => s.reducedMotion);

  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion || !shellRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.js-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.85,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, shellRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const activeStateMeta =
    ASSISTANT_STATES.find((item) => item.id === assistantState) ?? ASSISTANT_STATES[0];

  return (
    <div
      ref={shellRef}
      className="relative z-10 flex h-full w-full flex-col overflow-hidden p-3 sm:p-5 lg:flex-row lg:gap-5 lg:p-6"
    >
      {/* LEFT PERSISTENT 3D ATMOSPHERE & ASSISTANT STAGE (~42% on desktop) */}
      <aside className="relative flex min-h-[34vh] flex-col justify-between px-2 py-2 lg:h-full lg:min-h-0 lg:w-[42%] lg:px-3 lg:py-2">
        {/* Top-left Identity Wordmark */}
        <header className="js-reveal flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/25 bg-slate-950/55 backdrop-blur-md">
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-cyan-300 via-blue-400 to-pink-400 shadow-[0_0_14px_rgba(34,211,238,0.85)]" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold tracking-tight text-white">
                {PORTFOLIO_CONTENT.profile.firstName.value}
              </p>
              <p className="font-mono-tech text-[10px] tracking-[0.2em] text-cyan-300/80 uppercase">
                Biomedical Engineering
              </p>
            </div>
          </div>

          <span className="glass-pill font-mono-tech inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] tracking-[0.16em] text-slate-300 uppercase lg:hidden">
            <span className={`h-2 w-2 rounded-full ${activeStateMeta.dotClass}`} />
            {activeStateMeta.label}
          </span>
        </header>

        {/* Center Optical Framing Ring for Milestone 2 Hybrid 3D Assistant */}
        <div className="js-reveal pointer-events-none my-auto flex flex-col items-center justify-center py-4 lg:py-0">
          <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52 lg:h-72 lg:w-72">
            {/* Subtle outer scientific lens ring */}
            <div className="absolute inset-0 rounded-full border border-cyan-300/15 shadow-[inset_0_0_40px_rgba(34,211,238,0.08)]" />
            <div className="absolute inset-4 rounded-full border border-violet-300/12" />

            {/* Subtle minimal corner alignment hairlines */}
            <span className="absolute top-2 left-1/2 h-3 w-px -translate-x-1/2 bg-cyan-300/35" />
            <span className="absolute bottom-2 left-1/2 h-3 w-px -translate-x-1/2 bg-cyan-300/35" />
            <span className="absolute top-1/2 left-2 h-px w-3 -translate-y-1/2 bg-cyan-300/35" />
            <span className="absolute top-1/2 right-2 h-px w-3 -translate-y-1/2 bg-cyan-300/35" />

            {/* Center Milestone 2 Mount Indicator */}
            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-center backdrop-blur-md">
              <Sparkles className="mb-1.5 h-4 w-4 text-cyan-300" />
              <p className="font-mono-tech text-[10px] tracking-[0.18em] text-cyan-200/90 uppercase">
                Hybrid 3D Stage
              </p>
              <p className="mt-0.5 text-xs text-slate-300/85">
                ARKit-ready mount · Milestone 2
              </p>
            </div>
          </div>
        </div>

        {/* Bottom-left Live Assistant Telemetry & Atmosphere State Bar */}
        <footer className="js-reveal flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`animate-bio-pulse h-2.5 w-2.5 rounded-full ${activeStateMeta.dotClass}`} />
            <div>
              <p className="font-mono-tech text-[11px] tracking-[0.16em] text-slate-100 uppercase">
                {AVATAR_CONFIG.assistantName} · {activeStateMeta.label}
              </p>
              <p className="text-xs text-slate-400">{activeStateMeta.description}</p>
            </div>
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            {ASSISTANT_STATES.map((stateItem) => {
              const active = assistantState === stateItem.id;
              return (
                <button
                  key={stateItem.id}
                  type="button"
                  onClick={() => setAssistantState(stateItem.id)}
                  className={`font-mono-tech cursor-pointer rounded-full border px-2.5 py-1 text-[10px] tracking-[0.12em] uppercase transition-all ${
                    active
                      ? stateItem.accentClass
                      : 'border-white/12 bg-slate-950/45 text-slate-400 hover:border-cyan-300/40 hover:text-slate-200'
                  }`}
                >
                  {stateItem.label}
                </button>
              );
            })}
          </div>
        </footer>
      </aside>

      {/* RIGHT LIQUID-GLASS WORKSPACE (~58% on desktop) */}
      <main className="glass-workspace bio-scroll js-reveal flex flex-1 flex-col overflow-y-auto rounded-[22px] p-5 sm:p-7 lg:h-full lg:w-[58%] lg:p-8">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span className="font-mono-tech text-[11px] tracking-[0.14em] text-slate-300 uppercase">
              Milestone 01 · Foundation Active
            </span>
          </div>

          {/* Adaptive Quality Tier Switcher (tests ordinary laptop / mobile performance scaling) */}
          <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/50 p-1">
            <Cpu className="ml-2 h-3.5 w-3.5 text-cyan-300/80" />
            <span className="font-mono-tech mr-1 text-[10px] tracking-[0.12em] text-slate-400 uppercase">
              GPU
            </span>
            {QUALITY_TIERS.map((tier) => {
              const active = qualityTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setQualityTier(tier.id)}
                  className={`font-mono-tech cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] tracking-[0.1em] uppercase transition ${
                    active
                      ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Positioning Preview (Verified Info Only) */}
        <section className="mt-6">
          <p className="font-mono-tech text-xs tracking-[0.18em] text-cyan-300/90 uppercase">
            {PORTFOLIO_CONTENT.profile.headline.value}
          </p>
          <h1 className="font-display mt-2.5 text-3xl leading-[1.12] font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
            Interactive Biomedical{' '}
            <span className="text-luminous-gradient">Engineering Portfolio</span>
          </h1>
          <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-[15px]">
            {PORTFOLIO_CONTENT.profile.internshipGoal.value}
          </p>

          {/* Interactive Atmosphere State Controls (accessible on mobile + desktop) */}
          <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-300" />
                <span className="font-mono-tech text-[11px] tracking-[0.14em] text-slate-200 uppercase">
                  Test Fluid AI Atmosphere States
                </span>
              </div>
              <span className="font-mono-tech text-[10px] tracking-[0.12em] text-slate-400 uppercase">
                GLSL FBM + Optical Particles
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ASSISTANT_STATES.map((stateItem) => {
                const active = assistantState === stateItem.id;
                const Icon =
                  stateItem.id === 'idle'
                    ? Radio
                    : stateItem.id === 'listening'
                      ? Mic
                      : stateItem.id === 'thinking'
                        ? Sparkles
                        : Volume2;
                return (
                  <button
                    key={stateItem.id}
                    type="button"
                    onClick={() => setAssistantState(stateItem.id)}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                      active
                        ? stateItem.accentClass
                        : 'border-white/10 bg-slate-900/45 text-slate-300 hover:border-cyan-400/35 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {stateItem.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Editable 9-Section Schema Readiness Overview */}
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-cyan-300" />
              <h2 className="font-display text-sm font-medium tracking-wide text-slate-100 uppercase">
                9-Section Editable Schema (Zero Fabricated Data)
              </h2>
            </div>
            <span className="font-mono-tech text-[10px] tracking-[0.12em] text-slate-400">
              src/data/portfolioData.ts
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {PORTFOLIO_SECTIONS.map((section) => {
              const isHome = section.id === 'home';
              return (
                <div key={section.id} className="glass-card rounded-xl px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[11px] font-medium text-cyan-300/90">
                      {section.index}
                    </span>
                    <span
                      className={`font-mono-tech rounded-full px-2 py-0.5 text-[9px] tracking-[0.1em] uppercase ${
                        isHome
                          ? 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30'
                          : 'bg-slate-800/80 text-slate-400 ring-1 ring-white/10'
                      }`}
                    >
                      {isHome ? 'Verified Goal' : 'Placeholder'}
                    </span>
                  </div>
                  <p className="font-display mt-1.5 text-sm font-medium text-white">
                    {section.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{section.shortDescription}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Architecture & Next Milestone Status Footer */}
        <section className="mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
          <div className="glass-card rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-cyan-300">
              <Layers className="h-4 w-4" />
              <span className="font-mono-tech text-[11px] tracking-[0.12em] uppercase">
                Modular Stack Live
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              React 19 · TypeScript · Vite · Three.js / R3F · GSAP · Zustand · Python FastAPI
              (local verified-knowledge SSE provider ready).
            </p>
          </div>

          <div className="glass-card rounded-xl p-3.5">
            <div className="flex items-center gap-2 text-violet-300">
              <ShieldCheck className="h-4 w-4" />
              <span className="font-mono-tech text-[11px] tracking-[0.12em] uppercase">
                Up Next · Milestone 02
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Temporary scientific 3D Hybrid Assistant (ARKit GLB-ready contract), cinematic
              entrance reveal, grounded streaming chat panel & voice visualizer.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
