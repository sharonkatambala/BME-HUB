import { Outlet } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { LeftNav } from "./LeftNav";
import { TopBar } from "./TopBar";
import { AIPanelProvider, useAIPanel } from "./AIPanel";

export function AppShell() {
  return (
    <AIPanelProvider>
      <div className="relative flex h-screen overflow-hidden bg-background text-foreground">
        {/* Subtle ambient gradient on the body — adds depth without competing for attention */}
        <div className="pointer-events-none fixed inset-0 -z-10 gradient-mesh opacity-40" />

        <LeftNav />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 min-h-0 overflow-y-auto">
            <Outlet />
          </main>
        </div>
        <FloatingAILauncher />
      </div>
    </AIPanelProvider>
  );
}

/** Mobile-only floating action button so the AI is always reachable on small screens. */
function FloatingAILauncher() {
  const { openPanel } = useAIPanel();
  return (
    <button
      onClick={() => openPanel({ source: "floating" })}
      className="md:hidden fixed bottom-6 right-6 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground shadow-elevation-high transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label="Open BME AI assistant"
    >
      <Sparkles className="h-5 w-5" />
    </button>
  );
}
