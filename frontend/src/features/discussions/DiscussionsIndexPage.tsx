import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowRight, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { TOPICS } from "./topics";

export function DiscussionsIndexPage() {
  const navigate = useNavigate();
  const { data: counts = {} } = useQuery<Record<string, number>>({
    queryKey: ["topic-counts", TOPICS.map((t) => t.slug).join(",")],
    queryFn: () => api.topicCounts(TOPICS.map((t) => t.slug)),
    staleTime: 30_000,
  });

  return (
    <div className="container max-w-6xl py-8 lg:py-10 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary/80">
            <MessageSquare className="h-3.5 w-3.5" />
            Discussions
          </div>
          <h1 className="mt-2 text-2xl lg:text-3xl font-semibold tracking-tight">
            Topic-focused conversations
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground leading-relaxed">
            Browse the community by topic. Pick an area you're studying — ask a question,
            share a paper, or jump into an ongoing thread.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPICS.map((t) => (
          <Card
            key={t.slug}
            onClick={() => navigate(`/discussions/${t.slug}`)}
            className="group cursor-pointer transition-all hover:shadow-elevation-medium hover:-translate-y-0.5"
          >
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${t.tone}`}
                >
                  <t.icon className="h-5 w-5" />
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Posts</div>
                  <div className="text-lg font-semibold tracking-tight">
                    {counts[t.slug] ?? 0}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-base font-semibold tracking-tight">{t.title}</div>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                  {t.description}
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs text-primary opacity-80 transition-transform group-hover:translate-x-0.5">
                Open topic
                <ArrowRight className="h-3 w-3" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
