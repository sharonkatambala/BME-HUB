import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  BookOpen,
  Users,
  Inbox,
  ArrowRight,
  TrendingUp,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth";
import { useAIPanel } from "@/components/shell/AIPanel";
import { useNotesList } from "@/features/notes/useNotes";
import { useFeedList } from "@/features/feed/useFeed";
import { useThreadsList } from "@/features/messages/useMessages";
import { useChatsList } from "@/features/chat/useChats";
import { formatRelative, initialsOf } from "@/lib/utils";

export function HomeRoute() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { openPanel } = useAIPanel();

  const { data: notes = [] } = useNotesList();
  const { data: posts = [] } = useFeedList();
  const { data: threads = [] } = useThreadsList();
  const { data: chats = [] } = useChatsList();

  const trendingNotes = useMemo(
    () =>
      [...notes]
        .sort(
          (a, b) =>
            b.like_count + b.comments_count + b.download_count -
            (a.like_count + a.comments_count + a.download_count),
        )
        .slice(0, 4),
    [notes],
  );
  const recentPosts = useMemo(() => posts.slice(0, 4), [posts]);
  const recentChats = useMemo(() => chats.slice(0, 4), [chats]);
  const totalUnread = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unread_count || 0), 0),
    [threads],
  );

  const firstName = (profile?.full_name ?? "there").split(" ")[0];

  return (
    <div className="container max-w-6xl py-8 lg:py-10 space-y-8">
      {/* Hero greeting */}
      <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 lg:p-10 shadow-elevation-low">
        <div className="pointer-events-none absolute inset-0 -z-10 gradient-mesh opacity-80" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />

        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary/80 font-semibold">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
          BME HUB · {profile?.university ?? "Open community"}
        </div>

        <h1 className="mt-3 text-3xl lg:text-4xl font-semibold tracking-tight">
          Welcome back,{" "}
          <span className="bg-gradient-to-r from-primary to-cyan-600 bg-clip-text text-transparent">
            {firstName}
          </span>
          .
        </h1>
        <p className="mt-2 max-w-2xl text-sm lg:text-base text-muted-foreground leading-relaxed">
          Pick up where you left off — chat with the BME AI, browse notes, or jump
          into discussions. The community is open to biomedical students worldwide.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {[
            "Explain how a pulse oximeter works",
            "Suggest a Year-3 project on prosthetics",
            "Outline a report on biocompatibility",
          ].map((q) => (
            <Button
              key={q}
              variant="secondary"
              size="sm"
              onClick={() => openPanel({ source: "home", seed: q })}
              className="bg-background/70 backdrop-blur hover:bg-background"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {q}
            </Button>
          ))}
          <Button size="sm" onClick={() => navigate("/chat")} className="ml-auto">
            Open BME AI
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Stat cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Notes available"
          value={notes.length}
          icon={BookOpen}
          tone="primary"
          onClick={() => navigate("/notes")}
        />
        <StatCard
          label="Community posts"
          value={posts.length}
          icon={Users}
          tone="secondary"
          onClick={() => navigate("/feed")}
        />
        <StatCard
          label="Unread messages"
          value={totalUnread}
          icon={Inbox}
          tone={totalUnread > 0 ? "alert" : "secondary"}
          onClick={() => navigate("/messages")}
        />
      </section>

      {/* Two-column content */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="hover:shadow-elevation-medium">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <TrendingUp className="h-4 w-4 text-primary" />
                </span>
                Trending notes
              </CardTitle>
              <Button variant="link" size="sm" onClick={() => navigate("/notes")}>
                Browse all
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {trendingNotes.length === 0 ? (
              <EmptyHint text="No notes yet — be the first to share one." />
            ) : (
              trendingNotes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => navigate(`/notes/${n.id}`)}
                  className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-secondary/60"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{n.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {n.owner.full_name}
                      {n.course ? ` · ${n.course}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-[11px] text-muted-foreground">
                    <span>♥ {n.like_count}</span>
                    <span>↓ {n.download_count}</span>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-elevation-medium">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Users className="h-4 w-4 text-primary" />
                </span>
                Active discussions
              </CardTitle>
              <Button variant="link" size="sm" onClick={() => navigate("/feed")}>
                Open feed
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentPosts.length === 0 ? (
              <EmptyHint text="No posts yet — start a conversation in the community." />
            ) : (
              recentPosts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl p-3 transition-colors hover:bg-secondary/60 cursor-pointer"
                  onClick={() => navigate("/feed")}
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground text-[10px] font-semibold">
                        {p.author.avatar_label ?? initialsOf(p.author.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-medium truncate">{p.author.full_name}</span>
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {formatRelative(p.created_at)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm line-clamp-2 leading-relaxed">{p.body}</p>
                  {p.kind === "question" && (
                    <Badge className="mt-2" variant="muted">
                      Question
                    </Badge>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="hover:shadow-elevation-medium">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <MessageSquare className="h-4 w-4 text-primary" />
                </span>
                Recent BME AI chats
              </CardTitle>
              <Button variant="link" size="sm" onClick={() => navigate("/chat")}>
                Open BME AI
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            {recentChats.length === 0 ? (
              <EmptyHint text="No AI chats yet — open BME AI to ask anything." />
            ) : (
              recentChats.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/chat/${c.id}`)}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-secondary/60"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{c.title}</div>
                  </div>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <div className="absolute inset-0 -z-10 gradient-mesh opacity-50" />
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <Sparkles className="h-4 w-4 text-primary" />
                </span>
                Announcements
              </CardTitle>
              <Badge variant="success">v0.3 · live</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm leading-relaxed">
            <p>
              <strong className="text-foreground">BME HUB is fully live.</strong>
              <span className="text-muted-foreground">
                {" "}Notes Hub, Community Feed, Realtime Messaging, and the BME AI assistant are all ready.
              </span>
            </p>
            <p className="text-muted-foreground">
              Suggestions or bugs? Post in the Community feed.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  onClick,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  tone: "primary" | "secondary" | "alert";
}) {
  const toneClasses = {
    primary: "from-primary/10 to-primary/5 hover:from-primary/15 hover:to-primary/5",
    secondary: "from-secondary/80 to-secondary/40 hover:from-secondary hover:to-secondary/60",
    alert: "from-amber-500/15 to-amber-500/5 hover:from-amber-500/20 hover:to-amber-500/10",
  }[tone];
  const iconBg = {
    primary: "bg-primary/15 text-primary",
    secondary: "bg-secondary text-muted-foreground",
    alert: "bg-amber-500/20 text-amber-700 dark:text-amber-400",
  }[tone];

  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br ${toneClasses} p-5 text-left shadow-elevation-low transition-all hover:shadow-elevation-medium hover:-translate-y-0.5`}
    >
      <div className="flex items-start justify-between">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground transition-transform group-hover:translate-x-0.5">
        Explore
        <ArrowRight className="h-3 w-3" />
      </div>
    </button>
  );
}

function EmptyHint({ text }: { text: string }) {
  return <p className="px-2.5 py-3 text-xs text-muted-foreground">{text}</p>;
}
