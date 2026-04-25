import { Search, Bell, Sparkles, LogOut, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/lib/auth";
import { useAIPanel } from "./AIPanel";
import { ThemeToggle } from "./ThemeToggle";

export function TopBar() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { openPanel } = useAIPanel();

  const handleSignOut = async () => {
    await signOut();
    navigate("/signin");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur-md md:px-6 glass">
      {/* Mobile brand */}
      <div className="md:hidden flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground text-xs font-bold">
          B
        </div>
        <span className="text-sm font-semibold tracking-tight">BME HUB</span>
      </div>

      {/* Search */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
        <Input
          placeholder="Search notes, posts, people…"
          className="h-10 pl-10 bg-secondary/40 border-transparent focus-visible:bg-background"
          aria-label="Search"
        />
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="soft"
          size="sm"
          className="hidden sm:inline-flex h-10 px-4"
          onClick={() => openPanel({ source: "topbar" })}
        >
          <Sparkles className="h-4 w-4" />
          Ask BME AI
        </Button>

        <ThemeToggle />

        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full ring-offset-background transition-shadow hover:ring-2 hover:ring-ring/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <Avatar className="h-9 w-9">
                {profile?.avatar_url && (
                  <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                )}
                <AvatarFallback className="bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground text-xs font-semibold">
                  {profile?.avatar_label ?? "BC"}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[15rem]">
            <DropdownMenuLabel>
              <div className="text-sm font-semibold">{profile?.full_name ?? "Guest"}</div>
              <div className="truncate text-xs text-muted-foreground">
                {profile?.university ?? profile?.email ?? ""}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/profile")}>
              <UserIcon className="h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void handleSignOut()}>
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
