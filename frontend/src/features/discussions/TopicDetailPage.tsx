import { useState, useRef, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Send, HelpCircle, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { useFeedList, useCreatePost } from "@/features/feed/useFeed";
import { PostCard } from "@/features/feed/PostCard";
import { TOPIC_BY_SLUG } from "./topics";
import { cn } from "@/lib/utils";

export function TopicDetailPage() {
  const params = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const slug = params.slug ?? "";
  const topic = TOPIC_BY_SLUG[slug];
  const { profile } = useAuth();
  const create = useCreatePost();

  const { data: posts = [], isLoading } = useFeedList(
    topic ? { tag: topic.slug } : undefined,
  );

  const [body, setBody] = useState("");
  const [kind, setKind] = useState<"text" | "question">("text");
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  if (!topic) {
    return (
      <div className="container max-w-3xl py-10 space-y-3">
        <p className="text-sm text-muted-foreground">Topic not found.</p>
        <Button variant="outline" onClick={() => navigate("/discussions")}>
          <ArrowLeft className="h-4 w-4" />
          Back to topics
        </Button>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    try {
      await create.mutateAsync({
        kind,
        body: text,
        tags: [topic.slug],
      });
      toast.success(kind === "question" ? "Question posted." : "Posted to topic.");
      setBody("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post.");
    }
  };

  return (
    <div className="container max-w-3xl py-8 lg:py-10 space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/discussions")}
        className="-ml-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to topics
      </Button>

      {/* Topic header */}
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${topic.tone}`}
            >
              <topic.icon className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight">{topic.title}</h1>
                <Badge variant="muted">#{topic.slug}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {topic.description}
              </p>
              <div className="mt-3 text-xs text-muted-foreground">
                <strong className="text-foreground">{posts.length}</strong>{" "}
                {posts.length === 1 ? "post" : "posts"} in this topic
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Composer */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="flex items-start gap-3">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground text-xs font-semibold">
                  {profile?.avatar_label ?? "ME"}
                </AvatarFallback>
              </Avatar>
              <Textarea
                ref={textRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={
                  kind === "question"
                    ? `Ask the ${topic.title} community a question…`
                    : `Share something with the ${topic.title} topic…`
                }
                rows={3}
                className="flex-1"
              />
            </div>
            <div className="flex items-center justify-between gap-2 pl-12">
              <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5">
                <KindBtn active={kind === "text"} onClick={() => setKind("text")} icon={MessageCircle}>
                  Post
                </KindBtn>
                <KindBtn active={kind === "question"} onClick={() => setKind("question")} icon={HelpCircle}>
                  Question
                </KindBtn>
              </div>
              <Button
                type="submit"
                disabled={create.isPending || !body.trim()}
                size="sm"
              >
                <Send className="h-4 w-4" />
                {create.isPending ? "Posting…" : "Post"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Posts list */}
      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading discussion…</div>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <topic.icon className="mx-auto h-8 w-8 text-muted-foreground" />
            <h3 className="mt-3 text-base font-semibold">No posts yet in {topic.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Be the first to start a conversation here.
            </p>
            <Button
              size="sm"
              className="mt-4"
              onClick={() => {
                setKind("question");
                textRef.current?.focus();
              }}
            >
              <HelpCircle className="h-4 w-4" />
              Ask the first question
            </Button>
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

function KindBtn({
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
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-elevation-low"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}
