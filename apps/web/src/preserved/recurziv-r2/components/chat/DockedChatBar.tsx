import type { FormEvent, RefObject } from 'react';
import { ArrowRight, Mic, User } from 'lucide-react';
import { DEMO_STUDIO_HOME } from '../../data/recreationData';

interface DockedChatBarProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: (query: string) => void;
  onProfileClick?: () => void;
  onMicClick?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Recreation of Recurziv's docked bottom pill chat bar (`#chat-row`) + 1-line AI disclaimer.
 * Unlocked and fully interactive in Milestone R2:
 * - Left circular profile button ("Your details" drawer arrives in R3)
 * - Editable text input ("what do you do?") with electric-cyan caret & focus glow
 * - Right microphone button (waveform visualizer arrives in R3) + glowing cyan circular Send arrow
 */
export function DockedChatBar({
  value,
  onChange,
  onSubmit,
  onProfileClick,
  onMicClick,
  inputRef,
}: DockedChatBarProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <div className="pointer-events-auto mt-[10px] flex flex-col">
      <form
        onSubmit={handleFormSubmit}
        className="rz-chat-dock flex h-[54px] items-center justify-between gap-2.5 px-[7px] lg:h-[49px]"
      >
        {/* Left: Circular Profile Button ("Your details") */}
        <button
          type="button"
          onClick={onProfileClick}
          aria-label="Your details"
          title="Your details (inline drawer arrives in Milestone R3)"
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
          placeholder={DEMO_STUDIO_HOME.inputPlaceholder}
          aria-label="Ask Demo Assistant a question"
          className="min-w-0 flex-1 bg-transparent px-1.5 text-[14px] text-white caret-[#00d4ff] placeholder:text-[#566a84] focus:outline-none"
        />

        {/* Right: Mic Trigger + Glowing Cyan Send Arrow */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onMicClick}
            aria-label="Speak your question"
            title="Voice waveform visualizer arrives in Milestone R3"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#7c92ad] transition hover:bg-cyan-400/10 hover:text-[#00d4ff]"
          >
            <Mic className="h-[16px] w-[16px]" />
          </button>

          <button
            type="submit"
            aria-label="Send question"
            className="flex h-[37px] w-[37px] cursor-pointer items-center justify-center rounded-full bg-[#00d4ff] text-[#03101d] shadow-[0_0_18px_rgba(0,212,255,0.58)] transition hover:scale-[1.04] hover:bg-[#38e2ff] hover:shadow-[0_0_24px_rgba(0,212,255,0.78)] active:scale-[0.97]"
          >
            <ArrowRight className="h-[17px] w-[17px] stroke-[2.2]" />
          </button>
        </div>
      </form>

      <p className="mt-[7px] px-2 text-[10px] leading-[1.35] tracking-[0.015em] text-[#6d7f98] lowercase sm:text-[10.5px]">
        {DEMO_STUDIO_HOME.disclaimer}
      </p>
    </div>
  );
}
