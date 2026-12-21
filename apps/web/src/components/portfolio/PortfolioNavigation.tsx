import { useEffect } from 'react';
import { ExternalLink, MessageSquare, X } from 'lucide-react';
import {
  ABIR_VERIFIED_PROFILE,
  PORTFOLIO_NAV_ITEMS,
  type PortfolioSectionId,
} from '../../data/abirPortfolioData';

interface PortfolioSectionTabsProps {
  activeSection: PortfolioSectionId;
  chatOpen: boolean;
  onSelectSection: (section: PortfolioSectionId) => void;
}

/**
 * Compact scrollable 8-section glass navigation rail inside the right panel header
 * for immediate 1-click desktop & mobile section browsing.
 */
export function PortfolioSectionTabs({
  activeSection,
  chatOpen,
  onSelectSection,
}: PortfolioSectionTabsProps) {
  return (
    <nav
      aria-label="Portfolio sections"
      className="rz-scroll -mx-1 mb-4 flex shrink-0 items-center gap-1.5 overflow-x-auto px-1 pb-2 md:flex-wrap md:overflow-visible md:pb-1"
    >
      {PORTFOLIO_NAV_ITEMS.map((item) => {
        const isActive = !chatOpen && activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            data-nav-section={item.id}
            onClick={() => onSelectSection(item.id)}
            className={`rz-mono shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-[9px] tracking-[0.11em] uppercase transition sm:px-2.5 sm:py-1 sm:text-[9.5px] ${
              isActive
                ? 'border-[#00d4ff]/80 bg-[#00d4ff]/15 text-[#8cf8ff] shadow-[0_0_12px_rgba(0,212,255,0.22)]'
                : 'border-white/10 bg-[#040d1e]/65 text-slate-400 hover:border-cyan-400/45 hover:text-slate-100'
            }`}
          >
            <span className="mr-1 opacity-55">{item.index}</span>
            {item.shortLabel}
          </button>
        );
      })}
    </nav>
  );
}

interface PortfolioNavOverlayProps {
  open: boolean;
  activeSection: PortfolioSectionId;
  chatCount: number;
  onClose: () => void;
  onSelectSection: (section: PortfolioSectionId) => void;
  onOpenChat: () => void;
}

/**
 * Full translucent dark-glass Navigation Drawer Overlay triggered by the top-right
 * 3-line hamburger menu on both desktop & mobile. Supports Escape-to-close.
 */
export function PortfolioNavOverlay({
  open,
  activeSection,
  chatCount,
  onClose,
  onSelectSection,
  onOpenChat,
}: PortfolioNavOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Portfolio navigation menu"
      className="fixed inset-0 z-50 flex items-center justify-end bg-[#02050d]/78 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className="rz-info-panel flex h-full w-full max-w-[440px] flex-col overflow-hidden p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-cyan-400/15 pb-4">
          <div>
            <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">
              navigation · 8 sections
            </p>
            <p className="mt-0.5 text-[15px] font-semibold text-white">
              {ABIR_VERIFIED_PROFILE.fullName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-cyan-400/30 bg-[#051226] text-slate-300 transition hover:border-cyan-300 hover:text-cyan-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rz-scroll mt-4 flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {PORTFOLIO_NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-drawer-section={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'border-[#00d4ff]/75 bg-[#00d4ff]/12 text-white shadow-[0_0_18px_rgba(0,212,255,0.16)]'
                    : 'border-white/[0.07] bg-[#040e20]/70 text-slate-200 hover:border-cyan-400/45 hover:bg-[#06162e]/80'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rz-mono text-[10px] text-[#00d4ff]/80">{item.index}</span>
                    <span className="text-[13.5px] font-medium">{item.label}</span>
                  </div>
                  <p className="mt-0.5 truncate pl-6 text-[11px] text-slate-400">{item.tagline}</p>
                </div>
                <span className="rz-mono text-[11px] text-cyan-400/60 transition group-hover:translate-x-0.5 group-hover:text-cyan-300">
                  →
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-cyan-400/15 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenChat();
            }}
            className="rz-mono inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-400/10 px-3 py-1.5 text-[10px] tracking-[0.14em] text-cyan-200 uppercase transition hover:border-cyan-300"
          >
            <MessageSquare className="h-3 w-3" />
            ai assistant {chatCount > 0 ? `(${chatCount})` : ''}
          </button>

          <div className="flex items-center gap-2">
            <a
              href={ABIR_VERIFIED_PROFILE.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="rz-mono inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              github <ExternalLink className="h-2.5 w-2.5" />
            </a>
            <a
              href={ABIR_VERIFIED_PROFILE.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="rz-mono inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-slate-300 transition hover:border-cyan-400/50 hover:text-cyan-200"
            >
              linkedin <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
