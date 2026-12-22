import { useState } from 'react';
import {
  Award,
  Briefcase,
  Calendar,
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  GraduationCap,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  ABIR_ACTIVITIES,
  ABIR_CERTIFICATIONS,
  ABIR_CLUBS,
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
      title: 'Medical Imaging & Vision',
      desc: 'Endoscopic surgical segmentation (LWANet, DeepLabV3+, SegFormer), carotid ultrasound denoising (84 scans, PSNR/SSIM/CNR), and CT fundamentals.',
    },
    {
      title: 'Applied Medical AI',
      desc: 'PyTorch deep learning, XGBoost ICU sepsis early-warning modeling, SVM prediction, and multi-agent biomedical assistants.',
    },
    {
      title: 'Biomedical Signals & Instrumentation',
      desc: 'EOG acquisition (Ag/AgCl, AD620AN, AD8232), MAX30102 optical HR/SpO₂, EDAN patient-monitor Ethernet telemetry, and hemodialysis exposure.',
    },
    {
      title: 'Embedded Systems & Edge AI',
      desc: 'STM32F429I-DISC1 (ADC/DMA/HID), NVIDIA Jetson Nano (ONNX/TensorRT), Raspberry Pi 5 (YOLOv11), and Arduino instrumentation.',
    },
  ];

  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="About Abir Ounifi">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">02 · about</p>
          <VerifiedBadge label="CV & GITHUB VERIFIED" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          {ABIR_VERIFIED_PROFILE.fullName}
        </h2>
        <p className="mt-1 text-[13.5px] text-cyan-200/90">
          {ABIR_VERIFIED_PROFILE.headline} · {ABIR_VERIFIED_PROFILE.institution}
        </p>
      </div>

      {/* Verified Summary Card */}
      <div className="rounded-2xl border border-cyan-400/20 bg-[#041024]/82 p-4 sm:p-5">
        <p className="text-[13.5px] leading-[1.65] text-slate-200">{ABIR_VERIFIED_PROFILE.bio}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] px-3.5 py-2.5 text-[12px] text-cyan-100">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#00d4ff]" />
          <span>{ABIR_VERIFIED_PROFILE.internshipObjective}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3.5 text-center">
          <button
            type="button"
            onClick={() => onNavigateSection('projects')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-[#00d4ff]">10</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              projects
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('experience')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-amber-200">2</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              hospital interns
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('achievements')}
            className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 transition hover:border-cyan-400/45"
          >
            <p className="text-[19px] font-semibold text-violet-300">11</p>
            <p className="rz-mono mt-0.5 text-[9px] tracking-[0.12em] text-slate-400 uppercase">
              certifications
            </p>
          </button>
        </div>
      </div>

      {/* 4 Core Biomedical Engineering Pillars */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {pillars.map((p) => (
          <div
            key={p.title}
            className="rounded-2xl border border-white/[0.08] bg-[#041024]/72 p-3.5"
          >
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
              <HeartPulse className="h-3.5 w-3.5 text-cyan-300" />
              {p.title}
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400">{p.desc}</p>
          </div>
        ))}
      </div>

      {/* Languages & Personal Skills (Verified from CV) */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/[0.08] bg-[#041024]/72 p-4">
          <p className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-cyan-300 uppercase">
            <Globe2 className="h-3.5 w-3.5" />
            languages
          </p>
          <ul className="mt-2.5 space-y-1.5 text-[12.5px]">
            {ABIR_VERIFIED_PROFILE.languages.map((lang) => (
              <li key={lang.name} className="flex items-center justify-between text-slate-200">
                <span>{lang.name}</span>
                <span className="rz-mono text-[10px] text-cyan-200/90 uppercase">{lang.level}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#041024]/72 p-4">
          <p className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-violet-300 uppercase">
            <Users className="h-3.5 w-3.5" />
            leadership & strengths
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {ABIR_VERIFIED_PROFILE.personalSkills.map((item) => (
              <span
                key={item}
                className="rz-mono rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] text-violet-100"
              >
                {item}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onAskAssistant('Give me a recruiter summary of Abir Ounifi and her PFE internship goals.')}
            className="rz-mono mt-3 inline-flex cursor-pointer items-center gap-1.5 text-[10px] tracking-[0.12em] text-cyan-300 uppercase hover:text-cyan-100"
          >
            <Sparkles className="h-3 w-3" />
            ask ai for recruiter brief →
          </button>
        </div>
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
                {ABIR_VERIFIED_PROFILE.degreeTitle}
              </h3>
              <p className="mt-0.5 text-[13px] text-cyan-200/90">
                {ABIR_VERIFIED_PROFILE.institution} · {ABIR_VERIFIED_PROFILE.university}
              </p>
              <p className="rz-mono mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400 uppercase">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-cyan-400/75" />
                  {ABIR_VERIFIED_PROFILE.educationPeriod}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-cyan-400/75" />
                  {ABIR_VERIFIED_PROFILE.location}
                </span>
              </p>
            </div>
          </div>
          <VerifiedBadge label="FINAL YEAR · GBM3" />
        </div>

        <div className="mt-4 border-t border-white/[0.08] pt-3.5">
          <p className="rz-mono text-[10px] tracking-[0.16em] text-cyan-300 uppercase">
            verified engineering-cycle semester projects at intek
          </p>
          <div className="mt-2.5 space-y-2 text-[12.5px] text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span>
                <strong className="text-white">GBM3 (2026–2027):</strong> Surgical Instrument Segmentation on Jetson Nano (EndoVis 2018) · Sup.: Dr. Anouar Ben Khalifa
              </span>
              <button
                type="button"
                onClick={() => onOpenProject('surgical-jetson')}
                className="rz-mono cursor-pointer text-[9.5px] text-cyan-300 uppercase hover:underline"
              >
                view →
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span>
                <strong className="text-white">PS4 (2025–2026):</strong> Eye-Movement Mouse Control (EOG + STM32 + MediaPipe) · Sup.: Dr. R. Garraoui &amp; Dr. A. Ben Khalifa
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
                <strong className="text-white">PS2 (2024–2025):</strong> HeartNova HR &amp; SpO₂ Embedded Monitor (Team) · Sup.: Dr. Hiba Helali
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
                <strong className="text-white">PS1 (2024–2025):</strong> Diabetes Prediction Application (MATLAB + SVM, Team) · Sup.: Dr. A. Chefi &amp; Dr. Z. Chebbi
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
            <VerifiedBadge label="CV & REPO VERIFIED" />
          </div>
          <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
            Biomedical &amp; Engineering Stack
          </h2>
          <p className="mt-1 text-[12.5px] text-slate-400">
            Verified across Abir Ounifi’s CV, academic engineering projects, and public GitHub repositories.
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
        <div className="flex items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">06 · experience</p>
          <VerifiedBadge label="2 HOSPITAL INTERNSHIPS" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          Clinical &amp; Engineering Experience
        </h2>
      </div>

      <div className="flex flex-col gap-3">
        {ABIR_VERIFIED_EXPERIENCE.map((exp) => (
          <article
            key={exp.id}
            className="rounded-2xl border border-cyan-400/26 bg-[#041024]/82 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10 text-cyan-300">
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
              <VerifiedBadge label={exp.badge} />
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-slate-200">{exp.summary}</p>

            <ul className="mt-3 space-y-1.5 text-[12.5px] leading-relaxed text-slate-300">
              {exp.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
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
                  onClick={() => onAskAssistant('Tell me about Abir’s hospital internships at M’hamed Bourguiba Regional Hospital.')}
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
            07 · achievements &amp; certifications
          </p>
          <VerifiedBadge label="11 CERTIFICATIONS" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          Certifications, Conferences &amp; Leadership
        </h2>
      </div>

      {/* 11 Verified Certifications */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {ABIR_CERTIFICATIONS.map((cert) => (
          <article
            key={cert.id}
            className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#041024]/78 p-3.5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rz-mono flex items-center gap-1.5 text-[9px] tracking-[0.13em] text-cyan-300 uppercase">
                  <Award className="h-3 w-3 shrink-0" />
                  {cert.category}
                </span>
                <span className="rz-mono text-[9.5px] text-amber-200/90">{cert.period}</span>
              </div>
              <h3 className="mt-1.5 text-[13.5px] leading-snug font-semibold text-white">
                {cert.title}
              </h3>
              <p className="mt-1 text-[11.5px] text-cyan-200/80">{cert.issuer}</p>
            </div>
            {cert.credentialNote && (
              <p className="rz-mono mt-2 border-t border-white/[0.06] pt-1.5 text-[9.5px] text-slate-400">
                {cert.credentialNote}
              </p>
            )}
          </article>
        ))}
      </div>

      {/* Conferences, Technical Visits & Seminars */}
      <div className="rounded-2xl border border-cyan-400/20 bg-[#041024]/76 p-4">
        <p className="rz-mono text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
          conferences, technical visits &amp; seminars
        </p>
        <div className="mt-3 space-y-3">
          {ABIR_ACTIVITIES.map((group) => (
            <div key={group.title}>
              <h3 className="text-[12.5px] font-semibold text-white">{group.title}</h3>
              <ul className="mt-1 space-y-1 text-[12px] text-slate-300">
                {group.items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400/80" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Clubs & Associations */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#041024]/72 p-4">
        <p className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-violet-300 uppercase">
          <Users className="h-3.5 w-3.5" />
          clubs &amp; engineering associations
        </p>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {ABIR_CLUBS.map((club) => (
            <div
              key={club.name}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[12px]"
            >
              <span className="font-medium text-slate-100">{club.name}</span>
              <span className="rz-mono shrink-0 text-[9.5px] text-slate-400">{club.period}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================== 08. CONTACT SECTION =========================== */
export function ContactSection({ onAskAssistant }: SharedSectionActions) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(ABIR_VERIFIED_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Clipboard API may be restricted in some non-HTTPS contexts
    }
  };

  return (
    <section className="flex flex-1 flex-col gap-4 pb-4" aria-label="Contact Abir Ounifi">
      <div>
        <div className="flex items-center gap-2">
          <p className="rz-mono text-[10px] tracking-[0.2em] text-[#00d4ff] uppercase">08 · contact</p>
          <VerifiedBadge label="OPEN FOR FEB 2027 PFE" />
        </div>
        <h2 className="mt-1 text-[23px] font-semibold tracking-[-0.02em] text-white sm:text-[26px]">
          International Internship &amp; Lab Inquiries
        </h2>
        <p className="mt-1 text-[13px] text-slate-300">
          {ABIR_VERIFIED_PROFILE.internshipObjective}
        </p>
      </div>

      {/* Primary Contact & Real CV Download Grid */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Direct Confirmed Email */}
        <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/32 bg-[#041024]/85 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
              <Mail className="h-3.5 w-3.5" />
              direct email
            </span>
            <VerifiedBadge label="CONFIRMED" />
          </div>
          <a
            href={`mailto:${ABIR_VERIFIED_PROFILE.email}`}
            className="mt-2.5 break-all text-[14px] font-semibold text-white transition hover:text-cyan-200"
          >
            {ABIR_VERIFIED_PROFILE.email}
          </a>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={`mailto:${ABIR_VERIFIED_PROFILE.email}`}
              className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-400/12 px-3 py-1 text-[9.5px] tracking-[0.12em] text-cyan-100 uppercase transition hover:bg-cyan-400/22"
            >
              send email
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="rz-mono inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[9.5px] tracking-[0.12em] text-slate-300 uppercase transition hover:border-cyan-400/45 hover:text-white"
            >
              {copiedEmail ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
              {copiedEmail ? 'copied' : 'copy'}
            </button>
          </div>
        </div>

        {/* Real Verified CV PDF Download */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-300/35 bg-gradient-to-br from-[#06152c]/90 to-[#040f22]/90 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rz-mono flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-amber-200 uppercase">
              <FileText className="h-3.5 w-3.5" />
              curriculum vitae
            </span>
            <VerifiedBadge label="PDF · 2 PAGES" />
          </div>
          <p className="mt-2.5 text-[14px] font-semibold text-white">
            {ABIR_VERIFIED_PROFILE.cvFileName}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-400">
            Biomedical Engineering · PFE Internship (Feb. 2027)
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={ABIR_VERIFIED_PROFILE.cvUrl}
              download={ABIR_VERIFIED_PROFILE.cvFileName}
              data-cv-download="true"
              className="rz-mono inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/15 px-3 py-1 text-[9.5px] tracking-[0.12em] text-amber-100 uppercase transition hover:bg-amber-400/25"
            >
              <Download className="h-3 w-3" />
              download cv
            </a>
            <a
              href={ABIR_VERIFIED_PROFILE.cvUrl}
              target="_blank"
              rel="noreferrer"
              className="rz-mono inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[9.5px] tracking-[0.12em] text-slate-300 uppercase transition hover:border-cyan-400/45 hover:text-white"
            >
              preview <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Verified Professional Profiles & Location/Phone */}
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={ABIR_VERIFIED_PROFILE.githubUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#041024]/80 p-4 transition hover:border-cyan-300 hover:bg-[#061833]"
        >
          <div className="flex items-center justify-between">
            <span className="rz-mono text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
              github
            </span>
            <VerifiedBadge />
          </div>
          <p className="mt-2 text-[15px] font-semibold text-white group-hover:text-cyan-100">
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
          className="group flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#041024]/80 p-4 transition hover:border-cyan-300 hover:bg-[#061833]"
        >
          <div className="flex items-center justify-between">
            <span className="rz-mono text-[10px] tracking-[0.16em] text-[#00d4ff] uppercase">
              linkedin
            </span>
            <VerifiedBadge label="CV & GITHUB" />
          </div>
          <p className="mt-2 text-[15px] font-semibold text-white group-hover:text-cyan-100">
            Ounifi Abir
          </p>
          <p className="mt-1 flex items-center gap-1 truncate text-[12px] text-slate-400">
            {ABIR_VERIFIED_PROFILE.linkedinDisplay}{' '}
            <ExternalLink className="h-3 w-3 shrink-0 text-cyan-300" />
          </p>
        </a>
      </div>

      {/* Location & Phone Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#041024]/65 px-4 py-3 text-[12px] text-slate-300">
        <span className="inline-flex items-center gap-2">
          <MapPin className="h-3.5 w-3.5 text-cyan-300" />
          {ABIR_VERIFIED_PROFILE.location}
        </span>
        <a
          href={ABIR_VERIFIED_PROFILE.phoneHref}
          className="rz-mono inline-flex items-center gap-2 text-[11.5px] text-cyan-200 transition hover:text-white"
        >
          <Phone className="h-3.5 w-3.5 text-cyan-300" />
          {ABIR_VERIFIED_PROFILE.phone}
        </a>
      </div>

      <button
        type="button"
        onClick={() =>
          onAskAssistant(
            'Summarize Abir Ounifi’s verified qualifications for an international biomedical internship supervisor.',
          )
        }
        className="rz-mono inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-400/12 px-4 py-2 text-[10.5px] tracking-[0.14em] text-cyan-100 uppercase transition hover:bg-cyan-400/22"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-200" />
        ask ai for recruiter brief
      </button>
    </section>
  );
}
