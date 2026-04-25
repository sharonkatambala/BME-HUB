import { NavLink } from "react-router-dom";
import {
  Home,
  MessageSquare,
  BookOpen,
  Users,
  Inbox,
  User,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/chat", label: "BME AI", icon: Sparkles },
  { to: "/notes", label: "Notes Hub", icon: BookOpen },
  { to: "/feed", label: "Community", icon: Users },
  { to: "/messages", label: "Messages", icon: Inbox },
  { to: "/discussions", label: "Discussions", icon: MessageSquare },
  { to: "/profile", label: "Profile", icon: User },
];

export function LeftNav() {
  return (
    <nav className="hidden md:flex w-64 shrink-0 flex-col border-r border-border/60 bg-card/40">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 px-5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground font-bold shadow-elevation-low">
          <span className="text-base">B</span>
          <div className="absolute -inset-0.5 -z-10 rounded-xl bg-gradient-to-br from-primary/30 to-cyan-600/30 blur-sm opacity-60" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">BME HUB</div>
          <div className="text-[10.5px] text-muted-foreground tracking-wide uppercase">
            Learn · Share · Innovate
          </div>
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-primary/10 text-primary shadow-elevation-low"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                )}
                <item.icon
                  className={cn(
                    "h-4 w-4 transition-transform group-hover:scale-110",
                    isActive ? "text-primary" : "",
                  )}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border/60 p-4 text-[11px] text-muted-foreground/80 leading-relaxed">
        <div className="font-medium text-foreground/80">Built for biomedical students.</div>
        <div className="mt-0.5 opacity-70">v0.3 · early access</div>
      </div>
    </nav>
  );
}
