import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Cpu,
  ExternalLink,
  FileCode2,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import {
  ABIR_VERIFIED_PROJECTS,
  type ProjectDomainCategory,
  type VerifiedProjectItem,
} from '../../data/abirPortfolioData';

interface ProjectsSectionProps {
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
  onAskAboutProject: (prompt: string) => void;
}

const DOMAIN_FILTERS: readonly { id: ProjectDomainCategory; label: string }[] = [
  { id: 'all', label: 'All (10)' },
  { id: 'ai-ml', label: 'AI / ML' },
  { id: 'medical-imaging', label: 'Imaging' },
  { id: 'signal-processing', label: 'Biosignals' },
  { id: 'embedded-systems', label: 'Embedded' },
  { id: 'clinical-web', label: 'Clinical Web' },
];

function artifactBadgeClass(status: VerifiedProjectItem['artifactStatus']): string {
  switch (status) {
    case 'Source Code':
      return 'border-cyan-400/45 bg-cyan-400/10 text-cyan-200';
    case 'Poster & Benchmarks':
      return 'border-emerald-300/45 bg-emerald-400/10 text-emerald-100';
    case 'Prototype & Report':
    case 'Architecture & Report':
      return 'border-amber-300/45 bg-amber-400/10 text-amber-100';
    case 'Report & Documentation':
      return 'border-violet-400/45 bg-violet-500/10 text-violet-200';
    default:
      return 'border-slate-400/35 bg-slate-500/15 text-slate-300';
  }
}

/**
 * Verified Biomedical Engineering Projects Showcase (10 original GitHub repositories)
 * with domain filtering, honest repository artifact badges, real prototype photography,
 * rich technical detail view, and direct "Ask AI about this project" integration.
 */
export function ProjectsSection({
  selectedProjectId,
  onSelectProject,
  onAskAboutProject,
}: ProjectsSectionProps) {
  const [filter, setFilter] = useState<ProjectDomainCategory>('all');

  const selectedProject = selectedProjectId
    ? ABIR_VERIFIED_PROJECTS.find((p) => p.id === selectedProjectId) ?? null
    : null;

  // Rich Technical Project Detail View
  if (selectedProject) {
    return (
      <section className="flex flex-1 flex-col gap-4 pb-4" aria-label={selectedProject.title}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-400/15 pb-3">
          <button
            type="button"
            onClick={() => onSelectProject(null)}
            className="rz-mono inline-flex cursor-pointer items-center gap-1.5 text-[10.5px] tracking-[0.14em] text-cyan-300 uppercase transition hover:text-cyan-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            all projects (10)
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onAskAboutProject(`Tell me more about ${selectedProject.title} and its verified results.`)
              }
              className="rz-mono inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-400/10 px-3 py-1 text-[10px] tracking-[0.12em] text-amber-100 uppercase transition hover:bg-amber-400/20"
            >
              <Sparkles className="h-3 w-3" />
              ask ai
            </button>
            <a
              href={selectedProject.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-cyan-400/55 bg-cyan-400/12 px-3 py-1 text-[10px] tracking-[0.12em] text-cyan-100 uppercase transition hover:bg-cyan-400/22"
            >
              github repo <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Header Meta */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rz-mono rounded-full border px-2.5 py-0.5 text-[9.5px] tracking-[0.12em] uppercase ${artifactBadgeClass(
                selectedProject.artifactStatus,
              )}`}
            >
              {selectedProject.artifactStatus}
            </span>
            <span className="rz-mono text-[10px] tracking-[0.14em] text-slate-400 uppercase">
              {selectedProject.period}
            </span>
          </div>

          <h2 className="mt-2.5 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-white sm:text-[25px]">
            {selectedProject.title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-cyan-200/85">
            {selectedProject.subtitle}
          </p>
          <p className="rz-mono mt-2 text-[10px] tracking-[0.06em] text-slate-400">
            {selectedProject.collaboration}
          </p>
        </div>

        {/* Verified Hardware / Experimental Photo or Research Deliverable */}
        {selectedProject.imageUrl && (
          <figure className="overflow-hidden rounded-2xl border border-cyan-400/22 bg-[#030b1a]">
            <img
              src={selectedProject.imageUrl}
              alt={selectedProject.imageCaption || selectedProject.title}
              className={
                selectedProject.imageFit === 'contain'
                  ? 'max-h-[380px] w-full bg-[#061124] object-contain object-center p-2'
                  : 'max-h-[280px] w-full object-cover object-center'
              }
              loading="lazy"
            />
            {selectedProject.imageCaption && (
              <figcaption className="border-t border-cyan-400/12 px-4 py-2 text-[11px] text-slate-400">
                {selectedProject.imageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Additional Verified Repository Figures Gallery (when available) */}
        {selectedProject.gallery && selectedProject.gallery.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {selectedProject.gallery.map((item, idx) => (
              <figure
                key={`${selectedProject.id}-fig-${idx}`}
                className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#030b1a]"
              >
                <img
                  src={item.url}
                  alt={item.caption}
                  className="max-h-[210px] w-full bg-[#051024] object-contain object-center p-1.5"
                  loading="lazy"
                />
                <figcaption className="border-t border-white/[0.06] px-3 py-2 text-[10.5px] leading-snug text-slate-400">
                  {item.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        )}

        {/* Overview + Artifact Scope Transparency */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#041024]/75 p-4">
          <h3 className="rz-mono text-[10px] tracking-[0.18em] text-[#00d4ff] uppercase">
            verified overview
          </h3>
          <p className="mt-2 text-[13.5px] leading-[1.62] text-slate-200">{selectedProject.overview}</p>
          <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.04] px-3 py-2 text-[11.5px] text-slate-300">
            <FileCode2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <span>{selectedProject.artifactNote}</span>
          </p>
        </div>

        {/* Objectives & System Architecture */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#041024]/70 p-4">
            <h3 className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-cyan-300 uppercase">
              <FlaskConical className="h-3.5 w-3.5" />
              objectives
            </h3>
            <ul className="mt-2.5 space-y-2 text-[12.5px] leading-relaxed text-slate-300">
              {selectedProject.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400/80" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#041024]/70 p-4">
            <h3 className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-violet-300 uppercase">
              <Cpu className="h-3.5 w-3.5" />
              architecture & pipeline
            </h3>
            <ul className="mt-2.5 space-y-2 text-[12.5px] leading-relaxed text-slate-300">
              {selectedProject.architecture.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="rz-mono text-[10px] text-violet-300/80">0{idx + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Verified Results & Technologies */}
        <div className="rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#05142b]/85 to-[#040d1e]/85 p-4">
          <h3 className="rz-mono text-[10px] tracking-[0.18em] text-amber-200 uppercase">
            reported results & evaluation
          </h3>
          <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-100">
            {selectedProject.verifiedResults.map((res, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300/85" />
                <span>{res}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-white/[0.08] pt-3">
            {selectedProject.technologies.map((tech) => (
              <span
                key={tech}
                className="rz-mono rounded-full border border-cyan-400/25 bg-cyan-400/[0.07] px-2.5 py-0.5 text-[10px] text-cyan-100"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        {/* Honest Limitations & Medical Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/25 bg-amber-400/[0.05] px-4 py-3 text-[11.5px] leading-relaxed text-slate-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/85" />
          <div>
            <p>
              <strong className="font-medium text-amber-100">Limitations: </strong>
              {selectedProject.limitations}
            </p>
            <p className="mt-1 text-slate-400">{selectedProject.disclaimer}</p>
          </div>
        </div>
      </section>
    );
  }

  // Main Projects Grid Showcase
  const filtered =
    filter === 'all'
      ? ABIR_VERIFIED_PROJECTS
      : ABIR_VERIFIED_PROJECTS.filter((p) => p.category === filter);

  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Verified Biomedical Engineering Projects">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">
            05 · verified github repositories
          </p>
          <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
            Biomedical Engineering Projects
          </h2>
          <p className="mt-1 text-[12.5px] text-slate-400">
            10 original public repositories from{' '}
            <a
              href="https://github.com/abirounifi"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline-offset-4 hover:underline"
            >
              github.com/abirounifi
            </a>{' '}
            with transparent artifact scope and reported results.
          </p>
        </div>
      </div>

      {/* Domain Filter Bar */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter projects by domain">
        {DOMAIN_FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rz-mono cursor-pointer rounded-full border px-2.5 py-1 text-[9.5px] tracking-[0.12em] uppercase transition ${
                active
                  ? 'border-cyan-300/80 bg-cyan-400/15 text-cyan-100'
                  : 'border-white/10 bg-[#040e20]/65 text-slate-400 hover:border-cyan-400/40 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Cards List */}
      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((proj) => (
          <article
            key={proj.id}
            data-project-card={proj.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#041024]/78 transition hover:border-cyan-400/45 hover:bg-[#05152e]/88"
          >
            {proj.imageUrl && (
              <div className="relative h-[126px] w-full overflow-hidden border-b border-white/[0.06] bg-[#030916]">
                <img
                  src={proj.imageUrl}
                  alt={proj.imageCaption || proj.title}
                  className="h-full w-full object-cover object-center opacity-85 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
                  loading="lazy"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041024] via-transparent to-transparent" />
              </div>
            )}

            <div className="flex flex-1 flex-col p-4">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span
                  className={`rz-mono rounded-full border px-2 py-0.5 text-[8.5px] tracking-[0.12em] uppercase ${artifactBadgeClass(
                    proj.artifactStatus,
                  )}`}
                >
                  {proj.artifactStatus}
                </span>
                <span className="rz-mono text-[9.5px] text-slate-500">{proj.period}</span>
              </div>

              <h3 className="mt-2 text-[15px] leading-snug font-semibold text-white group-hover:text-cyan-100">
                {proj.title}
              </h3>

              <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-slate-300">
                {proj.subtitle}
              </p>

              <div className="mt-3 flex flex-wrap gap-1">
                {proj.technologies.slice(0, 4).map((tech) => (
                  <span
                    key={tech}
                    className="rz-mono rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[9px] text-cyan-200/85"
                  >
                    {tech}
                  </span>
                ))}
                {proj.technologies.length > 4 && (
                  <span className="rz-mono px-1 py-0.5 text-[9px] text-slate-500">
                    +{proj.technologies.length - 4}
                  </span>
                )}
              </div>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 mt-3.5">
                <button
                  type="button"
                  data-open-project={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  className="rz-mono cursor-pointer text-[10px] tracking-[0.12em] text-[#00d4ff] uppercase transition hover:text-[#8cf8ff]"
                >
                  inspect details →
                </button>
                <a
                  href={proj.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${proj.title} repository on GitHub`}
                  className="rz-mono inline-flex items-center gap-1 text-[10px] text-slate-400 transition hover:text-white"
                >
                  github <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
