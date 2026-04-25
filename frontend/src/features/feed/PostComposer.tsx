import { useRef, useState } from "react";
import { Image as ImageIcon, Link2, HelpCircle, Type, X, Send } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { FeedPostKind } from "@/lib/api";
import { useCreatePost } from "./useFeed";
import { cn } from "@/lib/utils";

export function PostComposer() {
  const { profile, session } = useAuth();
  const [kind, setKind] = useState<FeedPostKind>("text");
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const create = useCreatePost();

  const reset = () => {
    setBody("");
    setLinkUrl("");
    setTagsInput("");
    setFiles([]);
  };

  const onSubmit = async () => {
    const text = body.trim();
    if (!text) return;
    if (kind === "link" && !linkUrl.trim()) {
      toast.error("Add a link URL.");
      return;
    }
    if (!session?.user?.id || !supabase) {
      toast.error("Not signed in.");
      return;
    }

    setSubmitting(true);
    try {
      const mediaPaths: string[] = [];
      if (kind === "image" && files.length > 0) {
        for (const f of files) {
          if (f.size > 8 * 1024 * 1024) {
            throw new Error(`${f.name} is over 8 MB`);
          }
          const safe = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const path = `${session.user.id}/${crypto.randomUUID()}-${safe}`;
          const { error } = await supabase.storage.from("feed").upload(path, f, {
            cacheControl: "3600",
            upsert: false,
            contentType: f.type,
          });
          if (error) throw new Error(error.message);
          mediaPaths.push(path);
        }
      }

      const tags = tagsInput
        .split(/[,\n]/)
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);

      await create.mutateAsync({
        kind,
        body: text,
        media_paths: mediaPaths,
        link_url: kind === "link" ? linkUrl.trim() : null,
        tags,
      });
      toast.success("Posted to community.");
      reset();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to post.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback>{profile?.avatar_label ?? "ME"}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={
                kind === "question"
                  ? "Ask the community a biomedical question…"
                  : "Share an idea, a thought, or a question…"
              }
              rows={3}
              className="resize-none"
            />

            {kind === "link" && (
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://…"
                inputMode="url"
              />
            )}

            {kind === "image" && (
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const next = Array.from(e.target.files ?? []).slice(0, 4);
                    setFiles(next);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon className="h-4 w-4" />
                  Choose images ({files.length}/4)
                </Button>
                {files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {files.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 rounded-md border bg-secondary px-2 py-1 text-xs"
                      >
                        <span className="truncate max-w-[160px]">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tags: ecg, careers, project (optional)"
              className="h-8"
            />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5">
                <KindBtn active={kind === "text"} onClick={() => setKind("text")} icon={Type}>
                  Text
                </KindBtn>
                <KindBtn active={kind === "image"} onClick={() => setKind("image")} icon={ImageIcon}>
                  Image
                </KindBtn>
                <KindBtn active={kind === "link"} onClick={() => setKind("link")} icon={Link2}>
                  Link
                </KindBtn>
                <KindBtn
                  active={kind === "question"}
                  onClick={() => setKind("question")}
                  icon={HelpCircle}
                >
                  Question
                </KindBtn>
              </div>
              <Button onClick={onSubmit} disabled={submitting || !body.trim()}>
                <Send className="h-4 w-4" />
                {submitting ? "Posting…" : "Post"}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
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
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors",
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
