import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import {
  useExperienceStore,
  type AssistantHudState,
  type AvatarVariant,
} from '../store/useExperienceStore';

interface LeftStageHudProps {
  onToggleMenu?: () => void;
}

const STATE_META: Record<
  AssistantHudState,
  { label: string; dotClass: string; textClass: string }
> = {
  idle: {
    label: 'IDLE',
    dotClass: 'bg-[#00d4ff] shadow-[0_0_10px_#00d4ff]',
    textClass: 'text-[#00d4ff]',
  },
  listening: {
    label: 'LISTENING',
    dotClass: 'bg-[#38bdf8] shadow-[0_0_12px_#38bdf8]',
    textClass: 'text-[#38bdf8]',
  },
  thinking: {
    label: 'THINKING',
    dotClass: 'bg-[#a78bfa] shadow-[0_0_12px_#a78bfa]',
    textClass: 'text-[#a78bfa]',
  },
  speaking: {
    label: 'SPEAKING',
    dotClass: 'bg-[#f472b6] shadow-[0_0_12px_#f472b6]',
    textClass: 'text-[#67e8f9]',
  },
  error: {
    label: 'ERROR',
    dotClass: 'bg-[#fb7185] shadow-[0_0_12px_#fb7185]',
    textClass: 'text-[#fb7185]',
  },
};

const PROTOTYPE_META: Record<
  AvatarVariant,
  { short: string; title: string; subtitle: string }
> = {
  'p4-neural-aura': {
    short: 'P4 · Neural Aura',
    title: 'Neural Aura',
    subtitle: 'default entity · 5-viseme neural speech articulation · live audio fft',
  },
  'p1-lattice': {
    short: 'P1 · Lattice',
    title: 'Luminous Neural Lattice',
    subtitle: 'preserved prototype · hollow translucent neural web & filaments',
  },
  'p2-constellation': {
    short: 'P2 · Constellation',
    title: 'Negative-Space Constellation',
    subtitle: 'preserved prototype · landmark contours & mandala star eyes',
  },
  'p3-filaments': {
    short: 'P3 · Filaments',
    title: 'Sculptural Flowing Filaments',
    subtitle: 'preserved prototype · zero-mesh optical streamlines & stardust',
  },
  'legacy-a1': {
    short: 'A1 · Ref',
    title: 'Preserved Milestone A1',
    subtitle: 'preserved reference · earlier holographic bust comparison',
  },
};

const ALL_STATES: readonly AssistantHudState[] = ['idle', 'listening', 'thinking', 'speaking', 'error'];
const ALL_VARIANTS: readonly AvatarVariant[] = [
  'p4-neural-aura',
  'p1-lattice',
  'p2-constellation',
  'p3-filaments',
  'legacy-a1',
];

/**
 * Clean public-ready Left 3D Stage HUD:
 * - Main recruiter stage stays distraction-free (brand mark, corner brackets, live AI status & audio toggle).
 * - Preserved Prototype Switcher (P4/P1/P2/P3/A1) and 5-state diagnostic controls are tucked cleanly
 *   inside the `(i)` Information Popover so they remain 100% accessible without cluttering the portfolio.
 */
export function LeftStageHud({ onToggleMenu }: LeftStageHudProps) {
  const assistantState = useExperienceStore((s) => s.assistantState);
  const setAssistantState = useExperienceStore((s) => s.setAssistantState);
  const avatarVariant = useExperienceStore((s) => s.avatarVariant);
  const setAvatarVariant = useExperienceStore((s) => s.setAvatarVariant);
  const soundEnabled = useExperienceStore((s) => s.soundEnabled);
  const toggleSound = useExperienceStore((s) => s.toggleSound);
  const audioEnergySource = useExperienceStore((s) => s.audioEnergySource);
  const ttsSyncMode = useExperienceStore((s) => s.ttsSyncMode);
  const setRoute = useExperienceStore((s) => s.setRoute);
  const infoPopoverOpen = useExperienceStore((s) => s.infoPopoverOpen);
  const setInfoPopoverOpen = useExperienceStore((s) => s.setInfoPopoverOpen);
  const replayPreloader = useExperienceStore((s) => s.replayPreloader);

  const meta = STATE_META[assistantState];
  const protoMeta = PROTOTYPE_META[avatarVariant];

  const handleToggleInfo = () => {
    setInfoPopoverOpen(!infoPopoverOpen);
  };

  const handleCloseInfo = () => {
    setInfoPopoverOpen(false);
  };

  const liveSyncTag =
    audioEnergySource === 'live-audio'
      ? ttsSyncMode === 'viseme-fft'
        ? 'VISEME · FFT'
        : 'LIVE FFT'
      : null;

  return (
    <aside className="pointer-events-none relative flex h-full w-full flex-col justify-between p-4 lg:w-[41.5%] lg:p-0">
      {/* Desktop Corner HUD L-Brackets framing the 3D stage (absent on mobile) */}
      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
        <span className="rz-corner rz-corner-tl" />
        <span className="rz-corner rz-corner-tr" />
        <span className="rz-corner rz-corner-bl" />
        <span className="rz-corner rz-corner-br" />
      </div>

      {/* Top Row: Brand Wordmark + Mobile Sound/Menu Controls */}
      <div className="pointer-events-auto relative z-20 flex items-center justify-between lg:px-6 lg:pt-5">
        <button
          type="button"
          onClick={() => setRoute('home')}
          className="group inline-flex cursor-pointer items-center gap-2 text-left focus:outline-none"
          aria-label="Abir Ounifi Portfolio Home"
        >
          <span className="text-[23px] font-bold tracking-[-0.03em] text-white lowercase sm:text-[25px]">
            abir
          </span>
          <span
            className="ml-0.5 inline-flex items-center gap-[3px] text-[#00d4ff]/90 transition-colors group-hover:text-amber-200"
            aria-hidden="true"
          >
            <span className="h-[15px] w-[2.5px] -skew-x-[18deg] bg-current" />
            <span className="h-[15px] w-[2px] -skew-x-[18deg] bg-current opacity-85" />
            <span className="h-[15px] w-[1.75px] -skew-x-[18deg] bg-current opacity-65" />
            <span className="h-[15px] w-[1.5px] -skew-x-[18deg] bg-current opacity-45" />
          </span>
          <span className="rz-mono ml-1.5 hidden text-[9.5px] tracking-[0.2em] text-slate-400/85 uppercase sm:inline">
            bme
          </span>
        </button>

        {/* Mobile Top-Right Controls (Mute + 3-line Hamburger) */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute AI assistant sound' : 'Enable AI assistant sound'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-cyan-400/25 bg-[#061124]/75 text-slate-200 backdrop-blur-md transition hover:border-cyan-400/65 hover:text-cyan-300"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={onToggleMenu}
            aria-label="Open menu"
            className="flex h-10 w-10 cursor-pointer flex-col items-end justify-center gap-[5px] px-2 text-slate-200 transition hover:text-cyan-300"
          >
            <span className="h-[1.5px] w-6 bg-current" />
            <span className="h-[1.5px] w-4 bg-current opacity-80" />
            <span className="h-[1.5px] w-5 bg-current opacity-65" />
          </button>
        </div>
      </div>

      {/* Bottom HUD Row: Clean Recruiter-Facing Telemetry + `(i)` Info & Prototype Diagnostics Popover */}
      <div className="pointer-events-auto relative z-20 mb-[84px] flex flex-col gap-2 lg:mb-0 lg:px-6 lg:pb-5">
        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-2.5" aria-live="polite">
            <button
              type="button"
              onClick={handleToggleInfo}
              aria-expanded={infoPopoverOpen}
              aria-label="AI entity information and prototype comparison"
              title="AI entity details & prototype comparison"
              className={`flex h-[24px] w-[24px] cursor-pointer items-center justify-center rounded-full border text-[11px] font-medium italic transition ${
                infoPopoverOpen
                  ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_12px_rgba(0,212,255,0.45)]'
                  : 'border-cyan-400/45 bg-[#051022]/80 text-cyan-300 hover:border-cyan-300 hover:bg-cyan-400/15'
              }`}
            >
              i
            </button>

            <span className={`rz-pulse-dot h-2.5 w-2.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />

            <p className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.2em] uppercase sm:text-[11px]">
              <span className="text-slate-400/90">NEURAL AURA</span>
              <span className="text-slate-600">·</span>
              <span className={meta.textClass}>{meta.label}</span>
              {liveSyncTag && (
                <span className="rounded border border-amber-300/45 bg-amber-400/10 px-1.5 py-[1px] text-[8.5px] tracking-[0.12em] text-amber-200">
                  {liveSyncTag}
                </span>
              )}
            </p>

            {/* Desktop inline speaker toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute AI assistant sound' : 'Unmute AI assistant sound'}
              title={soundEnabled ? 'Mute female voice output' : 'Enable female voice output'}
              className="ml-1 hidden cursor-pointer items-center justify-center text-cyan-400/80 transition hover:text-cyan-200 lg:inline-flex"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
            </button>
          </div>
        </div>

        {/* Floating Information & Prototype Comparison Popover (keeps recruiter UI clean while preserving P1/P2/P3/A1!) */}
        {infoPopoverOpen && (
          <div
            role="dialog"
            aria-label="AI Entity Information and Prototype Comparison"
            className="rz-info-panel absolute bottom-10 left-0 z-30 w-[318px] rounded-2xl p-4 sm:w-[356px] lg:bottom-14 lg:left-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-300/60 bg-gradient-to-tr from-cyan-400/25 via-indigo-400/25 to-amber-300/25 shadow-[0_0_20px_rgba(0,212,255,0.45)]">
                  <span className="h-4 w-4 rounded-full bg-cyan-100 shadow-[0_0_10px_#fff]" />
                </span>
                <div>
                  <p className="text-[12.5px] font-medium tracking-[0.16em] text-white uppercase">
                    {protoMeta.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400 lowercase">
                    {protoMeta.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseInfo}
                aria-label="Close AI entity details"
                className="cursor-pointer text-slate-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Preserved Visual Prototype Comparison Switcher (P4 Default + P1/P2/P3/A1) */}
            <div className="mt-3.5 border-t border-cyan-400/12 pt-3">
              <p className="rz-mono mb-2 text-[9px] tracking-[0.16em] text-slate-400 uppercase">
                visual entity · preserved prototypes
              </p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="AI entity visual prototype selector">
                {ALL_VARIANTS.map((variant) => {
                  const active = avatarVariant === variant;
                  const item = PROTOTYPE_META[variant];
                  return (
                    <button
                      key={variant}
                      type="button"
                      data-prototype={variant}
                      onClick={() => setAvatarVariant(variant)}
                      className={`rz-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] tracking-[0.1em] uppercase transition ${
                        active
                          ? variant === 'p4-neural-aura'
                            ? 'border-amber-300/80 bg-gradient-to-r from-cyan-500/20 to-amber-400/20 text-amber-100'
                            : variant === 'p2-constellation'
                              ? 'border-pink-400/75 bg-pink-500/15 text-pink-100'
                              : variant === 'p3-filaments'
                                ? 'border-violet-400/75 bg-violet-500/15 text-violet-100'
                                : variant === 'legacy-a1'
                                  ? 'border-slate-300/60 bg-slate-500/20 text-slate-100'
                                  : 'border-[#00d4ff]/85 bg-[#00d4ff]/15 text-[#7cf6ff]'
                          : 'border-white/10 bg-[#040b18]/70 text-slate-400 hover:border-cyan-400/45 hover:text-slate-100'
                      }`}
                    >
                      {item.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5-State Diagnostic Inspection Pills */}
            <div className="mt-3 border-t border-cyan-400/12 pt-3">
              <p className="rz-mono mb-2 text-[9px] tracking-[0.16em] text-slate-400 uppercase">
                state preview · live diagnostics
              </p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Avatar state selector">
                {ALL_STATES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    data-state={st}
                    onClick={() => setAssistantState(st)}
                    className={`rz-mono cursor-pointer rounded-full border px-2 py-0.5 text-[9.5px] uppercase transition ${
                      assistantState === st
                        ? st === 'error'
                          ? 'border-rose-400/75 bg-rose-500/15 text-rose-200'
                          : st === 'thinking'
                            ? 'border-violet-400/75 bg-violet-500/15 text-violet-200'
                            : st === 'speaking'
                              ? 'border-pink-400/70 bg-cyan-400/15 text-cyan-100'
                              : 'border-cyan-400/75 bg-cyan-400/15 text-cyan-200'
                        : 'border-white/10 text-slate-400 hover:border-cyan-400/40 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-cyan-400/12 pt-2.5">
              <span className="rz-mono text-[9.5px] tracking-[0.14em] text-slate-500 uppercase">
                gpu shaders · 5 live states
              </span>
              <button
                type="button"
                onClick={() => {
                  handleCloseInfo();
                  replayPreloader();
                }}
                className="rz-mono inline-flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.1em] text-[#00d4ff]/80 lowercase transition hover:text-[#6ef0ff]"
              >
                <RotateCcw className="h-3 w-3" />
                replay intro
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
