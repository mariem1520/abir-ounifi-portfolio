import type { FormEvent, RefObject } from 'react';
import { ArrowRight, Mic, MicOff, Square, User } from 'lucide-react';
import { DEMO_STUDIO_HOME } from '../../data/recreationData';
import type { MicStatus } from '../../store/useExperienceStore';

interface DockedChatBarProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: (query: string) => void;
  onStop?: () => void;
  onProfileClick?: () => void;
  onMicClick?: () => void;
  isBusy?: boolean;
  micStatus?: MicStatus;
  inputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Docked bottom pill chat bar (`#chat-row`) + 1-line grounded AI disclaimer.
 * Connected to real FastAPI SSE text chat, microphone speech recognition,
 * and instant interruption controls (Milestone C2).
 */
export function DockedChatBar({
  value,
  onChange,
  onSubmit,
  onStop,
  onProfileClick,
  onMicClick,
  isBusy = false,
  micStatus = 'idle',
  inputRef,
}: DockedChatBarProps) {
  const isListening = micStatus === 'listening';
  const isRequestingMic = micStatus === 'requesting';
  const micUnavailable = micStatus === 'unsupported' || micStatus === 'denied';

  const hasDraft = value.trim().length > 0;
  const showStop = isBusy && !hasDraft;

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) {
      // Submitting a new message cleanly interrupts active speech/streaming inside sendMessage
      onSubmit(trimmed);
      return;
    }
    if (isBusy) {
      onStop?.();
    }
  };

  return (
    <div className="pointer-events-auto mt-[10px] flex flex-col">
      <form
        onSubmit={handleFormSubmit}
        className="rz-chat-dock flex h-[54px] items-center justify-between gap-2.5 px-[7px] lg:h-[49px]"
      >
        {/* Left: Circular Profile / Session Overview Button */}
        <button
          type="button"
          onClick={onProfileClick}
          aria-label="Toggle assistant conversation view"
          title="Toggle overview / conversation thread"
          className="flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#00d4ff]/35 bg-[#051226] text-[#00d4ff]/80 transition hover:border-[#00d4ff]/80 hover:text-[#6ef0ff]"
        >
          <User className="h-[15px] w-[15px]" />
        </button>

        {/* Center: Live Editable Question Input */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={
            isListening
              ? 'listening — speak your question or tap mic to stop...'
              : isRequestingMic
                ? 'initializing microphone — allow browser permission if prompted...'
                : DEMO_STUDIO_HOME.inputPlaceholder
          }
          aria-label="Ask Abir's AI Assistant a question"
          className="min-w-0 flex-1 bg-transparent px-1.5 text-[14px] text-white caret-[#00d4ff] placeholder:text-[#566a84] focus:outline-none"
        />

        {/* Right: Real Microphone Trigger + Send / Interrupt Button */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onMicClick}
            data-mic-status={micStatus}
            aria-label={
              isListening
                ? 'Stop listening'
                : isRequestingMic
                  ? 'Cancel microphone initialization'
                  : 'Speak your question via microphone'
            }
            title={
              isListening
                ? 'Listening — click to stop'
                : isRequestingMic
                  ? 'Initializing microphone — click to cancel'
                  : micUnavailable
                    ? 'Microphone unavailable or denied (click to retry; text chat works anytime)'
                    : 'Speak your question via microphone'
            }
            className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition ${
              isListening
                ? 'border border-cyan-300/80 bg-cyan-400/20 text-cyan-200 shadow-[0_0_16px_rgba(0,212,255,0.55)]'
                : isRequestingMic
                  ? 'border border-amber-300/60 bg-amber-400/15 text-amber-200'
                  : micUnavailable
                    ? 'text-rose-300/80 hover:bg-rose-400/10 hover:text-rose-200'
                    : 'text-[#7c92ad] hover:bg-cyan-400/10 hover:text-[#00d4ff]'
            }`}
          >
            {micUnavailable ? (
              <MicOff className="h-[16px] w-[16px]" />
            ) : (
              <Mic className={`h-[16px] w-[16px] ${isListening || isRequestingMic ? 'animate-pulse' : ''}`} />
            )}
          </button>

          <button
            type="submit"
            aria-label={showStop ? 'Interrupt assistant response' : 'Send question'}
            title={showStop ? 'Stop streaming / voice playback' : 'Send question'}
            className={`flex h-[37px] w-[37px] cursor-pointer items-center justify-center rounded-full transition active:scale-[0.97] ${
              showStop
                ? 'border border-amber-300/75 bg-amber-400/20 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.38)] hover:bg-amber-400/30'
                : 'bg-[#00d4ff] text-[#03101d] shadow-[0_0_18px_rgba(0,212,255,0.58)] hover:scale-[1.04] hover:bg-[#38e2ff] hover:shadow-[0_0_24px_rgba(0,212,255,0.78)]'
            }`}
          >
            {showStop ? (
              <Square className="h-[13px] w-[13px] fill-current" />
            ) : (
              <ArrowRight className="h-[17px] w-[17px] stroke-[2.2]" />
            )}
          </button>
        </div>
      </form>

      <p className="mt-[7px] px-2 text-[10px] leading-[1.35] tracking-[0.015em] text-[#6d7f98] lowercase sm:text-[10.5px]">
        {DEMO_STUDIO_HOME.disclaimer}
      </p>
    </div>
  );
}
