import { useState } from "react";
import { Users, HelpCircle } from "lucide-react";
import { PostComposer } from "./PostComposer";
import { PostCard } from "./PostCard";
import { useFeedList } from "./useFeed";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Tab = "all" | "questions";

export function FeedPage() {
  const [tab, setTab] = useState<Tab>("all");
  const { data: posts = [], isLoading } = useFeedList(
    tab === "questions" ? { kind: "question" } : undefined,
  );

  return (
    <div className="container max-w-2xl py-8 space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Community</h1>
        <p className="text-sm text-muted-foreground">
          Share ideas, ask questions, learn from biomedical engineering students worldwide.
        </p>
      </div>

      <PostComposer />

      <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5 w-fit">
        <TabBtn active={tab === "all"} onClick={() => setTab("all")} icon={Users}>
          All posts
        </TabBtn>
        <TabBtn active={tab === "questions"} onClick={() => setTab("questions")} icon={HelpCircle}>
          Questions
        </TabBtn>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading feed…</div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-muted-foreground" />
            <h3 className="mt-3 text-base font-semibold">Quiet here</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Be the first to share something with the community.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}
