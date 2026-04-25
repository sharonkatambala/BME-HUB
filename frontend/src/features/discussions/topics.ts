import {
  Activity,
  Brain,
  Cpu,
  HeartPulse,
  Microscope,
  Stethoscope,
  Bone,
  GraduationCap,
  Briefcase,
  ScrollText,
} from "lucide-react";

export interface DiscussionTopic {
  /** URL slug — also used as the post tag */
  slug: string;
  /** Human-friendly title */
  title: string;
  /** One-sentence description */
  description: string;
  /** Lucide icon */
  icon: React.ComponentType<{ className?: string }>;
  /** Tailwind colour token for the icon tile */
  tone: string;
}

export const TOPICS: DiscussionTopic[] = [
  {
    slug: "biosignals",
    title: "ECG & Biosignals",
    description:
      "Electrocardiography, EEG, EMG, signal processing, filters, artefact rejection.",
    icon: Activity,
    tone: "from-rose-500/15 to-rose-500/5 text-rose-600 dark:text-rose-400",
  },
  {
    slug: "imaging",
    title: "Medical Imaging",
    description: "MRI, CT, ultrasound, X-ray, PET — physics, reconstruction, AI.",
    icon: Brain,
    tone: "from-indigo-500/15 to-indigo-500/5 text-indigo-600 dark:text-indigo-400",
  },
  {
    slug: "devices",
    title: "Devices & Equipment",
    description: "Infusion pumps, ventilators, defibrillators, anaesthesia machines.",
    icon: Stethoscope,
    tone: "from-cyan-500/15 to-cyan-500/5 text-cyan-600 dark:text-cyan-400",
  },
  {
    slug: "implants",
    title: "Implants & Prosthetics",
    description: "Prostheses, pacemakers, orthopaedic implants, biocompatibility.",
    icon: Bone,
    tone: "from-amber-500/15 to-amber-500/5 text-amber-600 dark:text-amber-400",
  },
  {
    slug: "software-ai",
    title: "Software & AI",
    description: "Medical software, ML in healthcare, FDA SaMD, clinical decision support.",
    icon: Cpu,
    tone: "from-violet-500/15 to-violet-500/5 text-violet-600 dark:text-violet-400",
  },
  {
    slug: "research",
    title: "Research & Labs",
    description: "Lab techniques, protocols, paper discussions, conference summaries.",
    icon: Microscope,
    tone: "from-emerald-500/15 to-emerald-500/5 text-emerald-600 dark:text-emerald-400",
  },
  {
    slug: "physiology",
    title: "Physiology & Anatomy",
    description: "Body systems, mechanics, fluid dynamics, tissue properties.",
    icon: HeartPulse,
    tone: "from-pink-500/15 to-pink-500/5 text-pink-600 dark:text-pink-400",
  },
  {
    slug: "projects",
    title: "Final-Year Projects",
    description: "Project ideas, supervisors, milestones, demo tips.",
    icon: GraduationCap,
    tone: "from-teal-500/15 to-teal-500/5 text-teal-600 dark:text-teal-400",
  },
  {
    slug: "careers",
    title: "Careers",
    description: "Internships, masters, residency, biomed industry, regulatory.",
    icon: Briefcase,
    tone: "from-blue-500/15 to-blue-500/5 text-blue-600 dark:text-blue-400",
  },
  {
    slug: "ethics",
    title: "Ethics & Policy",
    description: "Patient safety, informed consent, AI ethics, regulation.",
    icon: ScrollText,
    tone: "from-stone-500/15 to-stone-500/5 text-stone-600 dark:text-stone-400",
  },
];

export const TOPIC_BY_SLUG: Record<string, DiscussionTopic> = Object.fromEntries(
  TOPICS.map((t) => [t.slug, t]),
);
