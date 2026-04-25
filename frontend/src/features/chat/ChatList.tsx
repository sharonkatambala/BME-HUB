import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Star, Pencil, Trash2, MoreHorizontal, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useChatsList, useToggleStar, useRenameChat, useDeleteChat } from "./useChats";

export function ChatList({
  activeChatId,
  onPick,
  onNewChat,
}: {
  activeChatId: string | null;
  onPick: (chatId: string) => void;
  onNewChat: () => void;
}) {
  const { data: chats = [], isLoading } = useChatsList();
  const star = useToggleStar();
  const rename = useRenameChat();
  const remove = useDeleteChat();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const starred = chats.filter((c) => c.starred);
  const recent = chats.filter((c) => !c.starred);

  const renderRow = (c: { id: string; title: string; starred: boolean }) => (
    <Row
      key={c.id}
      chat={c}
      active={c.id === activeChatId}
      editing={editingId === c.id}
      editValue={editValue}
      setEditValue={setEditValue}
      onPick={() => onPick(c.id)}
      onStar={() => star.mutate(c.id)}
      onRenameStart={() => {
        setEditingId(c.id);
        setEditValue(c.title);
      }}
      onRenameCommit={() => {
        const title = editValue.trim();
        if (title && title !== c.title) {
          rename.mutate({ chatId: c.id, title });
        }
        setEditingId(null);
      }}
      onRenameCancel={() => setEditingId(null)}
      onDelete={() => {
        if (confirm("Delete this chat?")) {
          remove.mutate(c.id, {
            onSuccess: () => {
              if (c.id === activeChatId) navigate("/chat");
            },
          });
        }
      }}
    />
  );

  return (
    <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r bg-card">
      <div className="flex items-center justify-between border-b p-3">
        <div className="text-sm font-semibold">BME AI</div>
        <Button size="sm" onClick={onNewChat}>
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </div>

      <ScrollArea className="flex-1 p-2 scrollbar-thin">
        {isLoading ? (
          <div className="p-4 text-xs text-muted-foreground animate-pulse">Loading recents…</div>
        ) : chats.length === 0 ? (
          <div className="p-6 text-center">
            <MessageSquare className="mx-auto h-6 w-6 text-muted-foreground" />
            <div className="mt-2 text-xs text-muted-foreground">
              No chats yet. Start one to get help with anything biomedical.
            </div>
          </div>
        ) : (
          <>
            {starred.length > 0 && (
              <div className="mb-3">
                <SectionHeader>Starred</SectionHeader>
                <div className="space-y-0.5">{starred.map(renderRow)}</div>
              </div>
            )}

            <SectionHeader>Recents</SectionHeader>
            <div className="space-y-0.5">{recent.map(renderRow)}</div>
          </>
        )}
      </ScrollArea>
    </aside>
  );
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </div>
  );
}

function Row({
  chat,
  active,
  editing,
  editValue,
  setEditValue,
  onPick,
  onStar,
  onRenameStart,
  onRenameCommit,
  onRenameCancel,
  onDelete,
}: {
  chat: { id: string; title: string; starred: boolean };
  active: boolean;
  editing: boolean;
  editValue: string;
  setEditValue: (v: string) => void;
  onPick: () => void;
  onStar: () => void;
  onRenameStart: () => void;
  onRenameCommit: () => void;
  onRenameCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors",
        active
          ? "bg-accent text-accent-foreground"
          : "hover:bg-secondary text-foreground",
      )}
    >
      <button onClick={onPick} className="flex-1 min-w-0 text-left">
        {editing ? (
          <Input
            autoFocus
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={onRenameCommit}
            onKeyDown={(e) => {
              if (e.key === "Enter") onRenameCommit();
              if (e.key === "Escape") onRenameCancel();
            }}
            className="h-7"
          />
        ) : (
          <span className="block truncate">{chat.title}</span>
        )}
      </button>
      {chat.starred && (
        <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-500" />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-7 w-7 shrink-0 transition-opacity",
              active ? "opacity-100" : "opacity-0 group-hover:opacity-100",
            )}
            aria-label="Chat options"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onStar}>
            <Star
              className={cn(
                "h-4 w-4",
                chat.starred ? "fill-amber-400 text-amber-500" : "",
              )}
            />
            {chat.starred ? "Unstar" : "Star"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onRenameStart}>
            <Pencil className="h-4 w-4" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={onDelete} className="text-destructive">
            <Trash2 className="h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
