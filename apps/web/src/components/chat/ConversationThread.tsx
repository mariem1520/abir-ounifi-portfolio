import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Mic,
  RefreshCw,
  Square,
  Trash2,
  Volume2,
  Waves,
} from 'lucide-react';
import {
  useExperienceStore,
  type AssistantActionHint,
  type ConversationMessage,
} from '../../store/useExperienceStore';

interface ConversationThreadProps {
  onBackToOverview: () => void;
  onReplayVoice: (messageId: string, content: string) => void;
  onStopVoice: () => void;
  onStopListening: () => void;
  onRetryMessage: (previousUserText: string) => void;
  onActionHint: (action: AssistantActionHint) => void;
  onClearHistory: () => void;
}

function formatProviderLabel(provider?: string, fallback?: boolean): string {
  if (!provider || provider === 'local_verified') {
    return fallback ? 'verified knowledge (fallback)' : 'verified knowledge';
  }
  return provider.replace('_', ' ');
}

export function ConversationThread({
  onBackToOverview,
  onReplayVoice,
  onStopVoice,
  onStopListening,
  onRetryMessage,
  onActionHint,
  onClearHistory,
}: ConversationThreadProps) {
  const messages = useExperienceStore((s) => s.messages);
  const speakingMessageId = useExperienceStore((s) => s.speakingMessageId);
  const soundEnabled = useExperienceStore((s) => s.soundEnabled);
  const ttsSyncMode = useExperienceStore((s) => s.ttsSyncMode);
  const audioEnergy = useExperienceStore((s) => s.audioEnergy);
  const micStatus = useExperienceStore((s) => s.micStatus);
  const interimTranscript = useExperienceStore((s) => s.interimTranscript);
  const backendHealth = useExperienceStore((s) => s.backendHealth);

  const bottomRef = useRef<HTMLDivElement>(null);
  const [slowWakeNotice, setSlowWakeNotice] = useState(false);

  const isAwaitingFirstToken = messages.some((m) => m.role === 'assistant' && m.streaming && !m.content);

  useEffect(() => {
    if (!isAwaitingFirstToken) {
      setSlowWakeNotice(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowWakeNotice(true), 2200);
    return () => window.clearTimeout(timer);
  }, [isAwaitingFirstToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, interimTranscript]);

  const findPrecedingUserPrompt = (index: number): string | null => {
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].content;
    }
    return null;
  };

  const renderSyncBadge = () => {
    if (micStatus === 'listening') {
      return (
        <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-400/10 px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-cyan-200 uppercase">
          <Mic className="h-2.5 w-2.5 animate-pulse" />
          mic live fft
        </span>
      );
    }
    if (ttsSyncMode === 'viseme-fft') {
      return (
        <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-cyan-500/15 to-amber-400/15 px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-amber-100 uppercase">
          <Waves className="h-2.5 w-2.5 text-cyan-300" />
          viseme+fft
        </span>
      );
    }
    if (ttsSyncMode === 'audio-fft') {
      return (
        <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-400/10 px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-cyan-100 uppercase">
          <Waves className="h-2.5 w-2.5 text-cyan-300" />
          audio fft
        </span>
      );
    }
    if (ttsSyncMode === 'browser-fallback') {
      return (
        <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-violet-400/45 bg-violet-500/10 px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-violet-200 uppercase">
          voice fallback
        </span>
      );
    }
    if (!soundEnabled || ttsSyncMode === 'muted') {
      return (
        <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-slate-400 uppercase">
          text only
        </span>
      );
    }
    return (
      <span className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-400/[0.06] px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] text-cyan-300/85 uppercase">
        {backendHealth?.online ? formatProviderLabel(backendHealth.aiProvider, backendHealth.aiFallback) : 'waking api'}
      </span>
    );
  };

  return (
    <section className="flex flex-1 flex-col gap-3.5" aria-label="AI Assistant Conversation">
      {/* Compact Session Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/12 pb-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="rz-mono inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] tracking-[0.14em] text-cyan-300/85 uppercase transition hover:text-cyan-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          overview
        </button>

        <div className="flex items-center gap-2">
          {renderSyncBadge()}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              aria-label="Clear session conversation"
              title="Clear session conversation"
              className="rz-mono inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[9.5px] tracking-[0.12em] text-slate-400 uppercase transition hover:border-rose-400/45 hover:text-rose-200"
            >
              <Trash2 className="h-2.5 w-2.5" />
              clear
            </button>
          )}
        </div>
      </div>

      {/* Live Microphone Interim Transcript & Real-Time FFT Level Meter */}
      {(micStatus === 'listening' || micStatus === 'requesting') && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/40 bg-cyan-400/[0.07] px-3.5 py-2.5"
        >
          <div className="min-w-0 flex-1">
            <p className="rz-mono text-[9.5px] tracking-[0.16em] text-cyan-300 uppercase">
              {micStatus === 'requesting' ? 'requesting microphone permission...' : 'listening · speak now'}
            </p>
            <p className="mt-0.5 truncate text-[13px] text-slate-100">
              {interimTranscript || 'awaiting speech input...'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live 5-bar RMS meter driven strictly by real Web Audio AnalyserNode */}
            <div className="flex h-6 shrink-0 items-end gap-[3px]" aria-hidden="true">
              {[0.55, 0.85, 1.0, 0.8, 0.5].map((weight, i) => {
                const hPct = Math.max(16, Math.min(100, Math.round(audioEnergy * weight * 115)));
                return (
                  <span
                    key={i}
                    className="w-[3px] rounded-full bg-cyan-300 transition-[height] duration-75"
                    style={{ height: `${hPct}%` }}
                  />
                );
              })}
            </div>
            <button
              type="button"
              onClick={onStopListening}
              aria-label="Stop microphone listening"
              className="rz-mono inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-300/50 bg-cyan-400/15 px-2.5 py-1 text-[9.5px] tracking-[0.12em] text-cyan-100 uppercase transition hover:bg-cyan-400/25"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              stop
            </button>
          </div>
        </div>
      )}

      {/* Session Message Stream */}
      <div className="flex flex-1 flex-col gap-3" aria-live="polite" aria-relevant="additions text">
        {messages.map((msg: ConversationMessage, idx: number) => {
          const isUser = msg.role === 'user';
          const isSpeakingThis = speakingMessageId === msg.id;
          const retryPrompt = msg.error ? findPrecedingUserPrompt(idx) : null;

          return (
            <article
              key={msg.id}
              data-role={msg.role}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl border px-4 py-3 text-[13.5px] leading-[1.58] sm:max-w-[88%] ${
                  isUser
                    ? 'border-cyan-400/35 bg-cyan-400/[0.10] text-cyan-50'
                    : msg.error
                      ? 'border-rose-400/45 bg-rose-500/[0.08] text-rose-100'
                      : 'border-white/10 bg-[#040f22]/85 text-slate-100'
                }`}
              >
                {msg.error && (
                  <div className="rz-mono mb-1.5 flex items-center gap-1.5 text-[10px] tracking-[0.14em] text-rose-300 uppercase">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    connection notice
                  </div>
                )}

                <p className="whitespace-pre-wrap">
                  {msg.content}
                  {msg.streaming && !msg.content && (
                    <span className="rz-mono text-[11px] tracking-[0.06em] text-cyan-200/80">
                      {slowWakeNotice
                        ? 'waking AI service (free-tier cold start may take ~20–40s on first visit)...'
                        : 'thinking...'}
                    </span>
                  )}
                  {msg.streaming && (
                    <span
                      className="ml-1 inline-block h-[13px] w-[7px] translate-y-[2px] animate-pulse bg-[#00d4ff]"
                      aria-hidden="true"
                    />
                  )}
                </p>

                {/* Assistant Action Chips + Voice Playback & Provenance Telemetry */}
                {!isUser && !msg.streaming && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.actions?.map((act, aIdx) => (
                        <button
                          key={`${act.target}-${aIdx}`}
                          type="button"
                          onClick={() => onActionHint(act)}
                          className="rz-mono inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-400/[0.08] px-2.5 py-0.5 text-[10px] tracking-[0.08em] text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-400/15"
                        >
                          <Compass className="h-3 w-3" />
                          {act.label}
                        </button>
                      ))}

                      {msg.error && retryPrompt && (
                        <button
                          type="button"
                          onClick={() => onRetryMessage(retryPrompt)}
                          className="rz-mono inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-300/50 bg-rose-400/10 px-2.5 py-0.5 text-[10px] tracking-[0.1em] text-rose-100 uppercase transition hover:bg-rose-400/20"
                        >
                          <RefreshCw className="h-3 w-3" />
                          retry
                        </button>
                      )}
                    </div>

                    {!msg.error && (
                      <div className="flex items-center gap-2">
                        <span className="rz-mono text-[9px] tracking-[0.12em] text-slate-500 uppercase">
                          {formatProviderLabel(msg.provider, msg.fallback)}
                          {msg.voiceMode === 'viseme-fft'
                            ? ' · viseme+fft'
                            : msg.voiceMode === 'audio-fft'
                              ? ' · audio fft'
                              : msg.voiceMode === 'browser-fallback'
                                ? ' · fallback voice'
                                : ''}
                        </span>

                        {soundEnabled && (
                          <button
                            type="button"
                            onClick={() =>
                              isSpeakingThis ? onStopVoice() : onReplayVoice(msg.id, msg.content)
                            }
                            aria-label={isSpeakingThis ? 'Stop voice playback' : 'Play female voice response'}
                            title={isSpeakingThis ? 'Stop voice' : 'Play voice response'}
                            className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border transition ${
                              isSpeakingThis
                                ? 'border-amber-300/70 bg-amber-400/15 text-amber-200'
                                : 'border-cyan-400/25 bg-cyan-400/[0.05] text-cyan-300 hover:border-cyan-300'
                            }`}
                          >
                            {isSpeakingThis ? <Square className="h-2.5 w-2.5 fill-current" /> : <Volume2 className="h-3 w-3" />}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </section>
  );
}
