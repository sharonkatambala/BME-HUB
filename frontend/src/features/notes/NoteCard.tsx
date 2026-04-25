import { useNavigate } from "react-router-dom";
import { BookOpen, Heart, Bookmark, MessageCircle, Download } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelative, initialsOf } from "@/lib/utils";
import { useToggleNoteLike, useToggleNoteSave } from "./useNotes";
import type { Note } from "@/lib/api";

export function NoteCard({ note }: { note: Note }) {
  const navigate = useNavigate();
  const like = useToggleNoteLike();
  const save = useToggleNoteSave();

  return (
    <Card
      className="group cursor-pointer transition-shadow hover:shadow-md"
      onClick={() => navigate(`/notes/${note.id}`)}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold">{note.title}</div>
              <div className="truncate text-xs text-muted-foreground">
                {note.course ?? "General"} {note.semester ? `· ${note.semester}` : ""}
              </div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              save.mutate(note.id);
            }}
            className={cn(
              "rounded-md p-1.5 transition-colors",
              note.saved_by_me
                ? "text-primary bg-primary/10"
                : "text-muted-foreground hover:text-foreground",
            )}
            aria-label={note.saved_by_me ? "Unsave" : "Save"}
          >
            <Bookmark className={cn("h-4 w-4", note.saved_by_me && "fill-current")} />
          </button>
        </div>

        {note.description && (
          <p className="line-clamp-2 text-xs text-muted-foreground">{note.description}</p>
        )}

        {note.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {note.tags.slice(0, 4).map((t) => (
              <Badge key={t} variant="muted">
                #{t}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-3">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-[10px]">
                {note.owner.avatar_label ?? initialsOf(note.owner.full_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium">{note.owner.full_name}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                {formatRelative(note.created_at)}
                {note.owner.university ? ` · ${note.owner.university}` : ""}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <button
              onClick={(e) => {
                e.stopPropagation();
                like.mutate(note.id);
              }}
              className={cn(
                "flex items-center gap-1 transition-colors",
                note.liked_by_me ? "text-rose-500" : "hover:text-foreground",
              )}
            >
              <Heart className={cn("h-3.5 w-3.5", note.liked_by_me && "fill-current")} />
              {note.like_count}
            </button>
            <span className="flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {note.comments_count}
            </span>
            <span className="flex items-center gap-1">
              <Download className="h-3.5 w-3.5" />
              {note.download_count}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
