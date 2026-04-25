import type { ReactNode } from "react";
import { Sparkles, BookOpen, Users, MessageSquare } from "lucide-react";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Hero panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-slate-950 p-12 text-white">
        {/* Mesh background */}
        <div className="pointer-events-none absolute inset-0 opacity-90">
          <div className="absolute -top-40 -left-40 h-[40rem] w-[40rem] rounded-full bg-primary/40 blur-3xl" />
          <div className="absolute top-1/2 -right-40 h-[36rem] w-[36rem] rounded-full bg-cyan-500/30 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] rounded-full bg-emerald-500/20 blur-3xl" />
        </div>
        {/* Subtle grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Brand */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 font-bold text-lg backdrop-blur ring-1 ring-white/15">
            B
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight">BME HUB</div>
            <div className="text-[11px] tracking-wider text-white/60 uppercase">
              For biomedical engineering students
            </div>
          </div>
        </div>

        {/* Hero copy */}
        <div className="relative space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium ring-1 ring-white/15 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            AI-powered biomedical companion
          </div>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight md:text-5xl">
            Learn. Connect.
            <br />
            <span className="bg-gradient-to-r from-cyan-300 to-teal-200 bg-clip-text text-transparent">
              Share. Innovate.
            </span>
          </h1>
          <p className="text-base text-white/70 leading-relaxed">
            One hub for notes, discussions, project collaboration, and an AI
            assistant trained on biomedical engineering — wherever you study.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <FeatureChip icon={BookOpen} label="Notes & resources" />
            <FeatureChip icon={Users} label="Community feed" />
            <FeatureChip icon={MessageSquare} label="Realtime messaging" />
            <FeatureChip icon={Sparkles} label="BME AI assistant" />
          </div>
        </div>

        <div className="relative text-xs text-white/50">© BME HUB · Open community</div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col items-center justify-center px-6 py-10 lg:px-12">
        <div className="w-full max-w-sm">
          {/* Mobile brand */}
          <div className="lg:hidden mb-8 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground font-bold">
              B
            </div>
            <div className="text-sm font-semibold tracking-tight">BME HUB</div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
          </div>
          {children}
          <div className="mt-7 text-center text-sm text-muted-foreground">{footer}</div>
        </div>
      </div>
    </div>
  );
}

function FeatureChip({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs ring-1 ring-white/10 backdrop-blur">
      <Icon className="h-3.5 w-3.5 text-white/80" />
      <span className="text-white/80">{label}</span>
    </div>
  );
}
