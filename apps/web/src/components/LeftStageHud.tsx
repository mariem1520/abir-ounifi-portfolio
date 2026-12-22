import { useEffect } from 'react';
import { RotateCcw, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import {
  useExperienceStore,
  type AssistantHudState,
  type AvatarVariant,
  type AvatarViewPreset,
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
    title: 'Neural Aura (Default)',
    subtitle: 'dissolving cyan/sapphire profile · viseme+fft neural speech · amber sparks',
  },
  'p1-lattice': {
    short: 'P1 · Lattice',
    title: 'Luminous Neural Lattice',
    subtitle: 'hollow translucent neural web · synaptic chords · trailing filaments',
  },
  'p2-constellation': {
    short: 'P2 · Constellation',
    title: 'Negative-Space Constellation',
    subtitle: 'poetic landmark contours · mandala star eyes · cosmic depth',
  },
  'p3-filaments': {
    short: 'P3 · Filaments',
    title: 'Sculptural Flowing Filaments',
    subtitle: 'zero-mesh optical streamlines · flowing photon fibers · stardust cloud',
  },
  'legacy-a1': {
    short: 'A1 · Ref',
    title: 'Preserved Milestone A1',
    subtitle: 'previous holographic bust preserved for direct comparison',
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
 * Left persistent 3D digital intelligence stage HUD (#face-frame) & bottom status telemetry.
 *
 * Public recruiter presentation:
 * - Clean, distraction-free stage showcasing P4 · NEURAL AURA with minimal live telemetry.
 * - Preserved visual prototypes (P4/P1/P2/P3/A1) and 5-state diagnostic controls remain fully
 *   accessible inside the (i) Information & Visual Lab popover for testing and comparison.
 */
export function LeftStageHud({ onToggleMenu }: LeftStageHudProps) {
  const assistantState = useExperienceStore((s) => s.assistantState);
  const setAssistantState = useExperienceStore((s) => s.setAssistantState);
  const avatarVariant = useExperienceStore((s) => s.avatarVariant);
  const setAvatarVariant = useExperienceStore((s) => s.setAvatarVariant);
  const soundEnabled = useExperienceStore((s) => s.soundEnabled);
  const toggleSound = useExperienceStore((s) => s.toggleSound);
  const ttsSyncMode = useExperienceStore((s) => s.ttsSyncMode);
  const micStatus = useExperienceStore((s) => s.micStatus);
  const backendHealth = useExperienceStore((s) => s.backendHealth);
  const rendererMode = useExperienceStore((s) => s.rendererMode);
  const avatarViewPreset = useExperienceStore((s) => s.avatarViewPreset);
  const setAvatarViewPreset = useExperienceStore((s) => s.setAvatarViewPreset);
  const setRoute = useExperienceStore((s) => s.setRoute);
  const infoPopoverOpen = useExperienceStore((s) => s.infoPopoverOpen);
  const setInfoPopoverOpen = useExperienceStore((s) => s.setInfoPopoverOpen);
  const replayPreloader = useExperienceStore((s) => s.replayPreloader);

  const meta = STATE_META[assistantState];
  const protoMeta = PROTOTYPE_META[avatarVariant];

  useEffect(() => {
    if (!infoPopoverOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInfoPopoverOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoPopoverOpen, setInfoPopoverOpen]);

  const handleToggleInfo = () => {
    setInfoPopoverOpen(!infoPopoverOpen);
  };

  const handleCloseInfo = () => {
    setInfoPopoverOpen(false);
  };

  const liveTelemetryBadge =
    micStatus === 'listening'
      ? {
          label: 'MIC FFT',
          cls: 'border-cyan-400/50 bg-cyan-400/12 text-cyan-200',
        }
      : ttsSyncMode === 'viseme-fft'
        ? {
            label: 'VISEME+FFT',
            cls: 'border-amber-300/55 bg-amber-400/12 text-amber-100',
          }
        : ttsSyncMode === 'audio-fft'
          ? {
              label: 'AUDIO FFT',
              cls: 'border-cyan-400/45 bg-cyan-400/12 text-cyan-200',
            }
          : ttsSyncMode === 'browser-fallback'
            ? {
                label: 'FALLBACK',
                cls: 'border-violet-400/45 bg-violet-500/12 text-violet-200',
              }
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
          className="group inline-flex cursor-pointer items-center gap-2 rounded-md text-left"
          aria-label="Abir Portfolio Home"
        >
          <span className="text-[23px] font-bold tracking-[-0.03em] text-white lowercase sm:text-[25px]">
            abir
          </span>
          <span
            className="ml-0.5 inline-flex items-center gap-[3px] text-[#00d4ff]/90 transition-colors group-hover:text-pink-300"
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
            aria-label="Open portfolio navigation menu"
            className="flex h-10 w-10 cursor-pointer flex-col items-end justify-center gap-[5px] rounded-lg px-2 text-slate-200 transition hover:text-cyan-300"
          >
            <span className="h-[1.5px] w-6 bg-current" />
            <span className="h-[1.5px] w-4 bg-current opacity-80" />
            <span className="h-[1.5px] w-5 bg-current opacity-65" />
          </button>
        </div>
      </div>

      {/* Bottom Clean Public Telemetry Strip + Collapsible Information & Visual Lab Popover */}
      <div className="pointer-events-auto relative z-20 mb-[84px] flex flex-col gap-2 lg:mb-0 lg:px-6 lg:pb-5">
        <div className="flex items-center justify-between pt-0.5 pr-14 lg:pr-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleInfo}
              aria-expanded={infoPopoverOpen}
              aria-controls="ai-assistant-info-popover"
              aria-label="About Abir's AI Assistant and Visual Lab"
              title="About AI Assistant & Visual Lab"
              className={`flex h-[24px] w-[24px] cursor-pointer items-center justify-center rounded-full border text-[11px] font-medium italic transition ${
                infoPopoverOpen
                  ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200 shadow-[0_0_12px_rgba(0,212,255,0.45)]'
                  : 'border-cyan-400/45 bg-[#051022]/80 text-cyan-300 hover:border-cyan-300 hover:bg-cyan-400/15'
              }`}
            >
              i
            </button>

            <span className={`rz-pulse-dot h-2.5 w-2.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />

            <p className="rz-mono flex items-center gap-2 text-[10px] tracking-[0.18em] uppercase sm:text-[11px]">
              <span className="text-slate-400/90">AI ASSISTANT</span>
              <span className="text-slate-600">·</span>
              <span className={meta.textClass}>{meta.label}</span>
              {liveTelemetryBadge && (
                <span
                  className={`rounded border px-1.5 py-[1px] text-[8.5px] tracking-[0.12em] ${liveTelemetryBadge.cls}`}
                >
                  {liveTelemetryBadge.label}
                </span>
              )}
            </p>

            {/* Desktop inline speaker toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute AI assistant sound' : 'Unmute AI assistant sound'}
              title={soundEnabled ? 'Mute voice output' : 'Unmute voice output'}
              className="ml-0.5 hidden cursor-pointer items-center justify-center rounded-md p-1 text-cyan-400/75 transition hover:text-cyan-200 lg:inline-flex"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
            </button>
          </div>
        </div>

        {/* Information & Visual Lab Popover (Hosts Preserved P4/P1/P2/P3/A1 Switcher & 5-State Diagnostics) */}
        {infoPopoverOpen && (
          <div
            id="ai-assistant-info-popover"
            role="dialog"
            aria-label="About Abir's AI Assistant and Visual Lab"
            className="rz-info-panel rz-scroll absolute bottom-12 left-0 z-30 max-h-[72vh] w-[min(92vw,364px)] overflow-y-auto rounded-2xl p-4 lg:bottom-16 lg:left-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-300/60 bg-gradient-to-tr from-cyan-400/25 via-violet-400/25 to-amber-300/25 shadow-[0_0_20px_rgba(0,212,255,0.45)]">
                  <span className="h-4 w-4 rounded-full bg-cyan-100 shadow-[0_0_10px_#fff]" />
                </span>
                <div>
                  <p className="text-[12.5px] font-medium tracking-[0.15em] text-white uppercase">
                    {protoMeta.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400 lowercase">
                    {protoMeta.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseInfo}
                aria-label="Close AI Assistant information popover"
                className="cursor-pointer rounded-md p-0.5 text-slate-400 transition hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live AI & Voice Pipeline Readout */}
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-[#030b1a]/75 px-3 py-2">
              <div>
                <p className="rz-mono text-[8.5px] tracking-[0.14em] text-slate-500 uppercase">ai engine</p>
                <p className="rz-mono mt-0.5 truncate text-[10px] text-cyan-200 uppercase">
                  {backendHealth?.online
                    ? backendHealth.aiProvider === 'local_verified'
                      ? 'verified knowledge'
                      : backendHealth.aiProvider.replace('_', ' ')
                    : 'connecting'}
                </p>
              </div>
              <div>
                <p className="rz-mono text-[8.5px] tracking-[0.14em] text-slate-500 uppercase">female voice</p>
                <p className="rz-mono mt-0.5 truncate text-[10px] text-amber-100 uppercase">
                  {backendHealth?.ttsVoice || 'aria neural'}
                </p>
              </div>
            </div>

            {/* Visual Lab: Preserved Prototypes (P4 Default + P1/P2/P3/A1 Comparison) */}
            <div className="mt-3.5 border-t border-cyan-400/12 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="rz-mono inline-flex items-center gap-1.5 text-[9.5px] tracking-[0.15em] text-cyan-300/90 uppercase">
                  <SlidersHorizontal className="h-3 w-3" />
                  visual lab · preserved models
                </span>
                <span className="rz-mono text-[8.5px] tracking-[0.1em] text-slate-500 uppercase">
                  default: p4
                </span>
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="AI entity visual prototype selector"
              >
                {ALL_VARIANTS.map((variant) => {
                  const active = avatarVariant === variant;
                  const item = PROTOTYPE_META[variant];
                  return (
                    <button
                      key={variant}
                      type="button"
                      data-prototype={variant}
                      onClick={() => setAvatarVariant(variant)}
                      className={`rz-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] tracking-[0.11em] uppercase transition ${
                        active
                          ? variant === 'p2-constellation'
                            ? 'border-pink-400/80 bg-pink-500/15 text-pink-100 shadow-[0_0_12px_rgba(244,114,182,0.3)]'
                            : variant === 'p3-filaments'
                              ? 'border-violet-400/80 bg-violet-500/15 text-violet-100 shadow-[0_0_12px_rgba(167,139,250,0.3)]'
                              : variant === 'p4-neural-aura'
                                ? 'border-amber-300/80 bg-gradient-to-r from-cyan-500/20 to-amber-400/20 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.28)]'
                                : variant === 'legacy-a1'
                                  ? 'border-slate-300/60 bg-slate-500/20 text-slate-100'
                                  : 'border-[#00d4ff]/85 bg-[#00d4ff]/15 text-[#7cf6ff] shadow-[0_0_12px_rgba(0,212,255,0.3)]'
                          : 'border-white/10 bg-[#040b18]/75 text-slate-400 hover:border-cyan-400/45 hover:text-slate-100'
                      }`}
                    >
                      {item.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5-State Diagnostic Preview Controls */}
            <div className="mt-3 border-t border-cyan-400/12 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="rz-mono text-[9.5px] tracking-[0.14em] text-slate-300 uppercase">
                  state preview
                </span>
                <span className="rz-mono text-[8.5px] text-slate-500 lowercase">
                  real chat drives live viseme+fft
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Avatar state selector">
                {ALL_STATES.map((st) => {
                  const active = assistantState === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      data-state={st}
                      onClick={() => setAssistantState(st)}
                      className={`rz-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] tracking-[0.13em] uppercase transition ${
                        active
                          ? st === 'error'
                            ? 'border-rose-400/75 bg-rose-500/15 text-rose-200'
                            : st === 'thinking'
                              ? 'border-violet-400/75 bg-violet-500/15 text-violet-200'
                              : st === 'speaking'
                                ? 'border-pink-400/70 bg-cyan-400/15 text-cyan-100'
                                : 'border-[#00d4ff]/80 bg-[#00d4ff]/15 text-[#6ef0ff]'
                          : 'border-white/10 bg-[#040b18]/65 text-slate-400 hover:border-cyan-400/40 hover:text-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* View Angle Diagnostic Selector (Presenter / Front / 3/4 Profile) */}
            <div className="mt-3 border-t border-cyan-400/12 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="rz-mono text-[9.5px] tracking-[0.14em] text-slate-300 uppercase">
                  camera angle
                </span>
                <span className="rz-mono text-[8.5px] text-slate-500 lowercase">
                  auto turns front when speaking
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Avatar view angle selector">
                {(
                  [
                    ['presenter', 'Presenter'],
                    ['front', 'Front'],
                    ['three-quarter', '3/4 View'],
                  ] as const satisfies readonly (readonly [AvatarViewPreset, string])[]
                ).map(([preset, label]) => {
                  const active = avatarViewPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      data-view-preset={preset}
                      onClick={() => setAvatarViewPreset(preset)}
                      className={`rz-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] uppercase transition ${
                        active
                          ? 'border-[#00d4ff]/80 bg-[#00d4ff]/15 text-[#6ef0ff]'
                          : 'border-white/10 bg-[#040b18]/65 text-slate-400 hover:border-cyan-400/40 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3.5 flex items-center justify-between border-t border-cyan-400/12 pt-2.5">
              <span className="rz-mono text-[9px] tracking-[0.13em] text-slate-500 uppercase">
                verified knowledge · {rendererMode === 'webgl2' ? 'webgl2 gpu' : 'hd 2d neural'}
              </span>
              <button
                type="button"
                onClick={() => {
                  handleCloseInfo();
                  replayPreloader();
                }}
                className="rz-mono inline-flex cursor-pointer items-center gap-1.5 rounded-md text-[10px] tracking-[0.1em] text-[#00d4ff]/85 lowercase transition hover:text-[#6ef0ff]"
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
