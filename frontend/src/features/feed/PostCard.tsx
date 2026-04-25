import { useState, type FormEvent } from "react";
import {
  ThumbsUp,
  Heart,
  Lightbulb,
  HelpCircle,
  MessageCircle,
  Trash2,
  Link as LinkIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { cn, formatRelative, initialsOf } from "@/lib/utils";
import type { FeedPost, FeedReactionKind } from "@/lib/api";
import {
  useReactPost,
  useDeletePost,
  useFeedComments,
  useAddFeedComment,
  useDeleteFeedComment,
} from "./useFeed";

const REACTIONS: { kind: FeedReactionKind; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { kind: "like", icon: ThumbsUp, label: "Like" },
  { kind: "love", icon: Heart, label: "Love" },
  { kind: "insight", icon: Lightbulb, label: "Insight" },
  { kind: "curious", icon: HelpCircle, label: "Curious" },
];

export function PostCard({ post }: { post: FeedPost }) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const react = useReactPost();
  const removePost = useDeletePost();

  const isAuthor = profile?.id === post.author_id;

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback>
              {post.author.avatar_label ?? initialsOf(post.author.full_name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold truncate">{post.author.full_name}</span>
              {post.author.university && (
                <span className="truncate text-xs text-muted-foreground">
                  · {post.author.university}
                </span>
              )}
              {post.kind === "question" && (
                <Badge>Question</Badge>
              )}
              <span className="ml-auto text-xs text-muted-foreground">
                {formatRelative(post.created_at)}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{post.body}</p>

            {post.kind === "link" && post.link_url && (
              <a
                href={post.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm text-primary hover:underline break-all"
              >
                <LinkIcon className="h-3.5 w-3.5" />
                {post.link_url}
              </a>
            )}

            {post.kind === "image" && post.media_urls.length > 0 && (
              <div
                className={cn(
                  "mt-2 grid gap-1.5 rounded-md overflow-hidden",
                  post.media_urls.length === 1 ? "grid-cols-1" : "grid-cols-2",
                )}
              >
                {post.media_urls.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt=""
                    className="h-48 w-full rounded-md object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            )}

            {post.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {post.tags.map((t) => (
                  <Badge key={t} variant="muted">
                    #{t}
                  </Badge>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center gap-1 border-t pt-3 text-xs">
              {REACTIONS.map(({ kind, icon: Icon, label }) => {
                const active = post.my_reactions.includes(kind);
                const count = post.reactions[kind] ?? 0;
                return (
                  <button
                    key={kind}
                    onClick={() => react.mutate({ postId: post.id, kind })}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                    aria-label={label}
                    title={label}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {count > 0 && <span>{count}</span>}
                  </button>
                );
              })}
              <button
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {post.comments_count}
              </button>
              {isAuthor && (
                <button
                  onClick={() => {
                    if (confirm("Delete this post?")) {
                      removePost.mutate(post.id);
                    }
                  }}
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {open && <CommentsSection postId={post.id} />}
      </CardContent>
    </Card>
  );
}

function CommentsSection({ postId }: { postId: string }) {
  const { profile } = useAuth();
  const { data: comments = [], isLoading } = useFeedComments(postId);
  const add = useAddFeedComment(postId);
  const del = useDeleteFeedComment(postId);
  const [body, setBody] = useState("");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    add.mutate(text, {
      onSuccess: () => setBody(""),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className="border-t pt-3 space-y-3">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          rows={1}
          className="min-h-[36px]"
        />
        <Button type="submit" size="sm" disabled={add.isPending || !body.trim()}>
          Post
        </Button>
      </form>

      {isLoading ? (
        <div className="text-xs text-muted-foreground">Loading…</div>
      ) : comments.length === 0 ? (
        <div className="text-xs text-muted-foreground">No comments yet.</div>
      ) : (
        <div className="space-y-2">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2 text-sm">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="text-[10px]">
                  {c.author.avatar_label ?? initialsOf(c.author.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0 rounded-md bg-secondary px-3 py-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium">{c.author.full_name}</span>
                  <span className="text-muted-foreground">{formatRelative(c.created_at)}</span>
                  {profile?.id === c.user_id && (
                    <button
                      onClick={() => del.mutate(c.id)}
                      className="ml-auto text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <p className="mt-0.5 whitespace-pre-wrap">{c.body}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
