import {
  AlertTriangle,
  Award,
  Briefcase,
  Cpu,
  ExternalLink,
  FileText,
  GraduationCap,
  HeartPulse,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react';
import {
  ABIR_ACHIEVEMENTS_SLOTS,
  ABIR_SKILL_GROUPS,
  ABIR_VERIFIED_EXPERIENCE,
  ABIR_VERIFIED_PROFILE,
  type PortfolioSectionId,
} from '../../data/abirPortfolioData';

interface SharedSectionActions {
  onNavigateSection: (section: PortfolioSectionId) => void;
  onOpenProject: (projectId: string) => void;
  onAskAssistant: (prompt: string) => void;
}

function PendingBadge({ label = 'PENDING' }: { label?: string }) {
  return (
    <span className="rz-mono inline-flex items-center rounded-full border border-amber-300/35 bg-amber-400/[0.08] px-2 py-0.5 text-[8.5px] tracking-[0.14em] text-amber-200 uppercase">
      {label}
    </span>
  );
}

function VerifiedBadge({ label = 'VERIFIED' }: { label?: string }) {
  return (
    <span className="rz-mono inline-flex items-center rounded-full border border-cyan-400/45 bg-cyan-400/10 px-2 py-0.5 text-[8.5px] tracking-[0.14em] text-cyan-200 uppercase">
      {label}
    </span>
  );
}

/* =========================== 02. ABOUT SECTION =========================== */
export function AboutSection({ onNavigateSection, onAskAssistant }: SharedSectionActions) {
  const pillars = [
    {
      title: 'AI & Machine Learning',
      desc: 'Clinical risk modeling (XGBoost, SVM), deep learning exploration, and multi-agent biomedical LLM assistants.',
    },
    {
      title: 'Medical Imaging',
      desc: 'Carotid ultrasound denoising & quality benchmarking (PSNR, SSIM, CNR) plus surgical segmentation concepts.',
    },
    {
      title: 'Biomedical Signals',
      desc: 'EOG acquisition with Ag/AgCl electrodes & AD620AN conditioning, optical HR/SpO₂ sensing, and ICU telemetry.',
    },
    {
      title: 'Embedded Systems',
      desc: 'STM32F429I-DISC1, Raspberry Pi 5 edge AI (YOLOv11), Arduino UNO instrumentation, and Jetson Nano targeting.',
    },
  ];

  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="About Abir Ounifi">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">02 · about</p>
          <VerifiedBadge label="GITHUB VERIFIED" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          {ABIR_VERIFIED_PROFILE.fullName}
        </h2>
        <p className="mt-1 text-[13.5px] text-cyan-200/90">
          {ABIR_VERIFIED_PROFILE.headline} · {ABIR_VERIFIED_PROFILE.institution}
        </p>
      </div>

      {/* Verified Summary Card */}
      <div className="rounded-2xl border border-cyan-400/20 bg-[#041024]/80 p-4 sm:p-5">
        <p className="text-[13.5px] leading-[1.65] text-slate-200">
          {ABIR_VERIFIED_PROFILE.fullName} is a final-year Biomedical Engineering student at{' '}
          <strong className="font-medium text-white">{ABIR_VERIFIED_PROFILE.institution}</strong> (
          {ABIR_VERIFIED_PROFILE.university}, {ABIR_VERIFIED_PROFILE.location}).{' '}
          {ABIR_VERIFIED_PROFILE.internshipObjective}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3.5 text-center">
          <button
            type="button"
            onClick={() => onNavigateSection('projects')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-[#00d4ff]">10</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              github repos
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('experience')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-amber-200">ICU</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              hospital intern
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('skills')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-violet-300">4</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              bme pillars
            </p>
          </button>
        </div>
      </div>

      {/* 4 Core Biomedical Engineering Pillars */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {pillars.map((p) => (
          <div
            key={p.title}
            className="rounded-2xl border border-white/[0.08] bg-[#041024]/70 p-3.5"
          >
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
              <HeartPulse className="h-3.5 w-3.5 text-cyan-300" />
              {p.title}
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">{p.desc}</p>
          </div>
        ))}
      </div>

      {/* Pending Personal Details (Strictly Transparent) */}
      <div className="rounded-2xl border border-amber-300/20 bg-amber-400/[0.04] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rz-mono text-[10px] tracking-[0.16em] text-amber-200 uppercase">
            additional profile fields
          </span>
          <PendingBadge />
        </div>
        <ul className="mt-2.5 space-y-1.5 text-[12px] text-slate-300">
          <li>• {ABIR_VERIFIED_PROFILE.pendingFields.extendedBio}</li>
          <li>• {ABIR_VERIFIED_PROFILE.pendingFields.availabilityWindow}</li>
          <li>• {ABIR_VERIFIED_PROFILE.pendingFields.languages}</li>
        </ul>
        <button
          type="button"
          onClick={() => onAskAssistant("What is Abir's verified background and what details are still pending?")}
          className="rz-mono mt-3 inline-flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.12em] text-cyan-300 uppercase hover:text-cyan-100"
        >
          <Sparkles className="h-3 w-3" />
          ask ai for verification summary →
        </button>
      </div>
    </section>
  );
}

/* =========================== 03. EDUCATION SECTION =========================== */
export function EducationSection({ onOpenProject }: SharedSectionActions) {
  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Education">
      <div>
        <div className="flex items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">03 · education</p>
          <VerifiedBadge />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          Academic Background
        </h2>
      </div>

      <article className="rounded-2xl border border-cyan-400/25 bg-[#041024]/82 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-300">
              <GraduationCap className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-[16px] font-semibold text-white">
                {ABIR_VERIFIED_PROFILE.institution}
              </h3>
              <p className="mt-0.5 text-[13px] text-cyan-200/90">
                {ABIR_VERIFIED_PROFILE.university} · Biomedical Engineering (Final Year)
              </p>
              <p className="rz-mono mt-1 flex items-center gap-1.5 text-[10px] text-slate-400 uppercase">
                <MapPin className="h-3 w-3 text-cyan-400/75" />
                {ABIR_VERIFIED_PROFILE.location}
              </p>
            </div>
          </div>
          <VerifiedBadge label="PUBLIC GITHUB" />
        </div>

        <div className="mt-4 border-t border-white/[0.08] pt-3.5">
          <p className="rz-mono text-[10px] tracking-[0.16em] text-cyan-300 uppercase">
            verified academic semester projects at intek
          </p>
          <div className="mt-2.5 space-y-2 text-[12.5px] text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span>
                <strong className="text-white">PS4 (2025–2026):</strong> Eye-Movement Mouse Control (EOG + STM32 + MediaPipe) · Sup.: Dr. R. Garraoui & Dr. B. K. Anouar
              </span>
              <button
                type="button"
                onClick={() => onOpenProject('eye-mouse-eog')}
                className="rz-mono cursor-pointer text-[9.5px] text-cyan-300 uppercase hover:underline"
              >
                view →
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span>
                <strong className="text-white">PS2 (2024–2025):</strong> HeartNova HR & SpO₂ Embedded Monitor (Team) · Sup.: Dr. H. Helali
              </span>
              <button
                type="button"
                onClick={() => onOpenProject('heartnova-arduino')}
                className="rz-mono cursor-pointer text-[9.5px] text-cyan-300 uppercase hover:underline"
              >
                view →
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span>
                <strong className="text-white">PS1 (2024–2025):</strong> Diabetes Prediction Application (MATLAB + SVM, Team) · Sup.: Dr. A. Chefi & Dr. Z. Chebbi
              </span>
              <button
                type="button"
                onClick={() => onOpenProject('diabetes-matlab-svm')}
                className="rz-mono cursor-pointer text-[9.5px] text-cyan-300 uppercase hover:underline"
              >
                view →
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.04] px-3.5 py-2.5 text-[12px] text-slate-300">
          <span>{ABIR_VERIFIED_PROFILE.pendingFields.degreeExactTitle}</span>
          <PendingBadge />
        </div>
      </article>
    </section>
  );
}

/* =========================== 04. TECHNICAL SKILLS =========================== */
export function SkillsSection({ onNavigateSection }: SharedSectionActions) {
  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Technical Skills">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">
              04 · technical skills
            </p>
            <VerifiedBadge label="REPO-VERIFIED" />
          </div>
          <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
            Biomedical & Engineering Stack
          </h2>
          <p className="mt-1 text-[12.5px] text-slate-400">
            Every technology below is directly extracted from Abir’s verified public GitHub repositories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateSection('projects')}
          className="rz-mono cursor-pointer text-[10px] tracking-[0.14em] text-cyan-300 uppercase hover:text-cyan-100"
        >
          see in projects →
        </button>
      </div>

      <div className="grid gap-3">
        {ABIR_SKILL_GROUPS.map((group) => (
          <article
            key={group.id}
            className="rounded-2xl border border-white/[0.09] bg-[#041024]/78 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-white">
                <Cpu className="h-4 w-4 text-cyan-300" />
                {group.title}
              </h3>
              <span className="rz-mono text-[9px] tracking-[0.14em] text-slate-400 uppercase">
                {group.pillarTag}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {group.verifiedItems.map((skill) => (
                <span
                  key={skill}
                  className="rz-mono rounded-full border border-cyan-400/28 bg-cyan-400/[0.08] px-2.5 py-1 text-[10.5px] text-cyan-100"
                >
                  {skill}
                </span>
              ))}
            </div>

            <p className="mt-3 border-t border-white/[0.06] pt-2 text-[11px] text-amber-200/80">
              {group.pendingNote}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* =========================== 06. EXPERIENCE SECTION =========================== */
export function ExperienceSection({ onOpenProject, onAskAssistant }: SharedSectionActions) {
  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Experience">
      <div>
        <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">06 · experience</p>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          Clinical & Engineering Experience
        </h2>
      </div>

      <div className="flex flex-col gap-3">
        {ABIR_VERIFIED_EXPERIENCE.map((exp) => (
          <article
            key={exp.id}
            className={`rounded-2xl border p-4 sm:p-5 ${
              exp.verified
                ? 'border-cyan-400/28 bg-[#041024]/82'
                : 'border-dashed border-amber-300/25 bg-amber-400/[0.03]'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    exp.verified
                      ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
                      : 'border-amber-300/30 bg-amber-400/10 text-amber-200'
                  }`}
                >
                  <Briefcase className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[15.5px] font-semibold text-white">{exp.role}</h3>
                  <p className="mt-0.5 text-[13px] text-cyan-200/85">{exp.organization}</p>
                  <p className="rz-mono mt-1 text-[10px] text-slate-400 uppercase">
                    {exp.period} · {exp.location}
                  </p>
                </div>
              </div>
              {exp.verified ? <VerifiedBadge label="HOSPITAL INTERNSHIP" /> : <PendingBadge />}
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-slate-200">{exp.summary}</p>

            <ul className="mt-3 space-y-1.5 text-[12.5px] leading-relaxed text-slate-300">
              {exp.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      exp.verified ? 'bg-cyan-400' : 'bg-amber-300/70'
                    }`}
                  />
                  <span>{h}</span>
                </li>
              ))}
            </ul>

            {exp.linkedProjectId && (
              <div className="mt-3.5 flex flex-wrap gap-2 border-t border-white/[0.08] pt-3">
                <button
                  type="button"
                  onClick={() => onOpenProject(exp.linkedProjectId!)}
                  className="rz-mono cursor-pointer rounded-full border border-cyan-400/45 bg-cyan-400/10 px-3 py-1 text-[10px] tracking-[0.12em] text-cyan-100 uppercase transition hover:bg-cyan-400/20"
                >
                  inspect sepsisdefender →
                </button>
                <button
                  type="button"
                  onClick={() => onAskAssistant('Tell me about Abir’s hospital MICU internship and SepsisDefender.')}
                  className="rz-mono inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1 text-[10px] tracking-[0.12em] text-amber-100 uppercase transition hover:bg-amber-400/20"
                >
                  <Sparkles className="h-3 w-3" />
                  ask ai
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

/* ====================== 07. ACHIEVEMENTS & CERTIFICATIONS ====================== */
export function AchievementsSection() {
  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Achievements and Certifications">
      <div>
        <div className="flex items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">
            07 · achievements & certifications
          </p>
          <PendingBadge label="AWAITING VERIFICATION" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          Honors, Awards & Certifications
        </h2>
        <p className="mt-1 text-[12.5px] text-slate-400">
          Kept strictly free of fabricated awards or certificates until Abir supplies verified credentials.
        </p>
      </div>

      <div className="grid gap-3">
        {ABIR_ACHIEVEMENTS_SLOTS.map((slot) => (
          <article
            key={slot.id}
            className="rounded-2xl border border-dashed border-amber-300/25 bg-[#041024]/70 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.14em] text-cyan-300 uppercase">
                <Award className="h-3.5 w-3.5" />
                {slot.category}
              </span>
              <PendingBadge />
            </div>
            <h3 className="mt-2 text-[15px] font-semibold text-white">{slot.title}</h3>
            <p className="rz-mono mt-1 text-[10px] text-slate-400">
              {slot.issuer} · {slot.period}
            </p>
            <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-300">{slot.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* =========================== 08. CONTACT SECTION =========================== */
export function ContactSection({ onAskAssistant }: SharedSectionActions) {
  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Contact Abir Ounifi">
      <div>
        <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">08 · contact</p>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          International Internship & Lab Inquiries
        </h2>
        <p className="mt-1 text-[13px] text-slate-300">
          {ABIR_VERIFIED_PROFILE.internshipObjective}
        </p>
      </div>

      {/* Verified Professional Profile Links */}
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={ABIR_VERIFIED_PROFILE.githubUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-cyan-400/30 bg-[#041024]/85 p-4 transition hover:border-cyan-300 hover:bg-[#061833]"
        >
          <div className="flex items-center justify-between">
            <span className="rz-mono text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
              github
            </span>
            <VerifiedBadge />
          </div>
          <p className="mt-2.5 text-[15px] font-semibold text-white group-hover:text-cyan-100">
            {ABIR_VERIFIED_PROFILE.githubHandle}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[12px] text-slate-400">
            10 public biomedical repositories <ExternalLink className="h-3 w-3 text-cyan-300" />
          </p>
        </a>

        <a
          href={ABIR_VERIFIED_PROFILE.linkedinUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-cyan-400/30 bg-[#041024]/85 p-4 transition hover:border-cyan-300 hover:bg-[#061833]"
        >
          <div className="flex items-center justify-between">
            <span className="rz-mono text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
              linkedin
            </span>
            <PendingBadge label="CONFIRM SLUG" />
          </div>
          <p className="mt-2.5 text-[15px] font-semibold text-white group-hover:text-cyan-100">
            Abir Ounifi
          </p>
          <p className="mt-1 flex items-center gap-1 truncate text-[12px] text-slate-400">
            /in/abir-ounifi-403a44253 <ExternalLink className="h-3 w-3 shrink-0 text-cyan-300" />
          </p>
        </a>
      </div>

      {/* Explicit LinkedIn URL Discrepancy Confirmation Callout */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/30 bg-amber-400/[0.06] px-4 py-3 text-[11.5px] leading-relaxed text-amber-100/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p>{ABIR_VERIFIED_PROFILE.linkedinDiscrepancyNote}</p>
      </div>

      {/* Pending Direct Email & CV PDF Slots */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#041024]/65 p-4">
          <div className="flex items-center justify-between">
            <span className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.14em] text-slate-300 uppercase">
              <Mail className="h-3.5 w-3.5 text-cyan-300" />
              direct email
            </span>
            <PendingBadge />
          </div>
          <p className="mt-2 text-[12px] text-slate-400">
            {ABIR_VERIFIED_PROFILE.pendingFields.email}
          </p>
        </div>

        <div className="rounded-2xl border border-dashed border-white/15 bg-[#041024]/65 p-4">
          <div className="flex items-center justify-between">
            <span className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.14em] text-slate-300 uppercase">
              <FileText className="h-3.5 w-3.5 text-cyan-300" />
              cv / resume pdf
            </span>
            <PendingBadge />
          </div>
          <p className="mt-2 text-[12px] text-slate-400">
            {ABIR_VERIFIED_PROFILE.pendingFields.cvPdf}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() =>
          onAskAssistant('Summarize Abir Ounifi’s verified qualifications for an international biomedical internship supervisor.')
        }
        className="rz-mono inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-400/12 px-4 py-2 text-[10.5px] tracking-[0.14em] text-cyan-100 uppercase transition hover:bg-cyan-400/22"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-200" />
        ask ai for recruiter brief
      </button>
    </section>
  );
}
