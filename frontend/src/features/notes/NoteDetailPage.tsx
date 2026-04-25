import { useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  Bookmark,
  Download,
  Sparkles,
  Trash2,
  MessageCircle,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import {
  useNote,
  useNoteComments,
  useToggleNoteLike,
  useToggleNoteSave,
  useAddNoteComment,
  useDeleteNoteComment,
  useDeleteNote,
  useSummarizeNote,
  useIncrementDownload,
} from "./useNotes";
import { QuizDialog } from "./QuizDialog";
import { useAuth } from "@/lib/auth";
import { useAIPanel } from "@/components/shell/AIPanel";
import { cn, formatRelative, initialsOf } from "@/lib/utils";

export function NoteDetailPage() {
  const params = useParams<{ noteId: string }>();
  const navigate = useNavigate();
  const noteId = params.noteId ?? null;
  const { profile } = useAuth();
  const { openPanel } = useAIPanel();

  const { data: note, isLoading, isError } = useNote(noteId);
  const { data: comments = [] } = useNoteComments(noteId);
  const like = useToggleNoteLike();
  const save = useToggleNoteSave();
  const addComment = useAddNoteComment(noteId ?? "");
  const deleteComment = useDeleteNoteComment(noteId ?? "");
  const removeNote = useDeleteNote();
  const summarize = useSummarizeNote();
  const incrementDownload = useIncrementDownload();

  const [comment, setComment] = useState("");

  if (isLoading) {
    return (
      <div className="container max-w-3xl py-8">
        <div className="text-sm text-muted-foreground">Loading note…</div>
      </div>
    );
  }
  if (isError || !note) {
    return (
      <div className="container max-w-3xl py-8 space-y-3">
        <div className="text-sm text-muted-foreground">Note not found.</div>
        <Button variant="outline" onClick={() => navigate("/notes")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Notes Hub
        </Button>
      </div>
    );
  }

  const isOwner = profile?.id === note.owner_id;

  const onComment = (e: FormEvent) => {
    e.preventDefault();
    const body = comment.trim();
    if (!body) return;
    addComment.mutate(body, {
      onSuccess: () => setComment(""),
      onError: (err) => toast.error(err.message),
    });
  };

  const onDownload = () => {
    if (!note.download_url) {
      toast.error("Download URL unavailable.");
      return;
    }
    incrementDownload.mutate(note.id);
    window.open(note.download_url, "_blank", "noopener,noreferrer");
  };

  const onSummarize = () => {
    const sourceText = [note.title, note.description].filter(Boolean).join("\n\n");
    summarize.mutate(
      { noteId: note.id, sourceText },
      {
        onSuccess: () => toast.success("Summary generated."),
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const onDelete = () => {
    if (!confirm("Delete this note? This is permanent.")) return;
    removeNote.mutate(note.id, {
      onSuccess: () => {
        toast.success("Note deleted.");
        navigate("/notes");
      },
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className="container max-w-3xl py-8 space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/notes")}>
        <ArrowLeft className="h-4 w-4" />
        Back to Notes Hub
      </Button>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <CardTitle className="text-xl">{note.title}</CardTitle>
              <CardDescription className="mt-1">
                {note.course ?? "General"}
                {note.semester ? ` · ${note.semester}` : ""}
              </CardDescription>
              <div className="mt-3 flex items-center gap-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="text-[11px]">
                    {note.owner.avatar_label ?? initialsOf(note.owner.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="text-xs">
                  <span className="font-medium">{note.owner.full_name}</span>
                  <span className="text-muted-foreground">
                    {note.owner.university ? ` · ${note.owner.university}` : ""}
                    {" · "}
                    {formatRelative(note.created_at)}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => like.mutate(note.id)}
                aria-label="Like"
              >
                <Heart
                  className={cn(
                    "h-4 w-4",
                    note.liked_by_me ? "fill-rose-500 text-rose-500" : "",
                  )}
                />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => save.mutate(note.id)}
                aria-label="Save"
              >
                <Bookmark
                  className={cn(
                    "h-4 w-4",
                    note.saved_by_me ? "fill-primary text-primary" : "",
                  )}
                />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {note.description && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{note.description}</p>
          )}
          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {note.tags.map((t) => (
                <Badge key={t} variant="muted">
                  #{t}
                </Badge>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onDownload}>
              <Download className="h-4 w-4" />
              Download ({note.download_count})
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                openPanel({
                  source: `note: ${note.title}`,
                  seed: `Explain the key concepts in this note: "${note.title}"${note.description ? `\n\n${note.description.slice(0, 600)}` : ""}`,
                })
              }
            >
              <Sparkles className="h-4 w-4" />
              Ask AI about this
            </Button>
            <QuizDialog note={note} />
            {isOwner && (
              <>
                <Button variant="outline" onClick={onSummarize} disabled={summarize.isPending}>
                  <Sparkles className="h-4 w-4" />
                  {summarize.isPending ? "Summarizing…" : note.ai_summary ? "Re-summarize" : "Generate AI summary"}
                </Button>
                <Button variant="ghost" className="text-destructive ml-auto" onClick={onDelete}>
                  <Trash2 className="h-4 w-4" />
                  Delete note
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {note.ai_summary && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              AI summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="markdown">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.ai_summary}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4" />
            Comments ({comments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={onComment} className="space-y-2">
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your thoughts or ask a question…"
              rows={2}
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={addComment.isPending || comment.trim().length === 0}>
                {addComment.isPending ? "Posting…" : "Post comment"}
              </Button>
            </div>
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-muted-foreground">No comments yet — be the first.</p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="text-[11px]">
                      {c.author.avatar_label ?? initialsOf(c.author.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium">{c.author.full_name}</span>
                      <span className="text-muted-foreground">
                        {formatRelative(c.created_at)}
                      </span>
                      {profile?.id === c.user_id && (
                        <button
                          onClick={() => deleteComment.mutate(c.id)}
                          className="ml-auto text-muted-foreground hover:text-destructive"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
