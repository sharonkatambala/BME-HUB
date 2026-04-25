import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, ChevronDown, Pencil, Sparkles, Star, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ChatMessage, ChatMode, ChatSummary } from "@/lib/api";
import { useDeleteChat, useRenameChat, useToggleStar } from "./useChats";

interface ChatThreadProps {
  chat: ChatSummary | null;
  messages: ChatMessage[];
  mode: ChatMode;
  pending?: boolean;
  pendingPrompt?: string;
  isEmpty?: boolean;
}

export function ChatThread({
  chat,
  messages,
  pending,
  pendingPrompt,
  isEmpty,
}: ChatThreadProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const combined = useMemo<ChatMessage[]>(() => {
    if (!pending) return messages;
    return [
      ...messages,
      ...(pendingPrompt
        ? [{ role: "user" as const, content: pendingPrompt }]
        : []),
      { role: "assistant" as const, content: "Thinking…" },
    ];
  }, [messages, pending, pendingPrompt]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [combined.length, pending]);

  return (
    // min-h-0 is critical — without it the flex child won't shrink below its
    // content size, and the composer below gets pushed off-screen.
    <div className="flex flex-1 min-w-0 min-h-0 flex-col">
      <ChatHeader chat={chat} />

      <div
        ref={scrollerRef}
        className="flex-1 min-h-0 overflow-y-auto scrollbar-thin"
      >
        {isEmpty && combined.length === 0 ? (
          <EmptyChat />
        ) : (
          <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
            {combined.map((m, i) => (
              <Bubble key={m.id ?? `${m.role}-${i}`} message={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ChatHeader({ chat }: { chat: ChatSummary | null }) {
  const navigate = useNavigate();
  const star = useToggleStar();
  const rename = useRenameChat();
  const remove = useDeleteChat();
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");

  useEffect(() => {
    setEditing(false);
  }, [chat?.id]);

  const startRename = () => {
    if (!chat) return;
    setEditValue(chat.title);
    setEditing(true);
  };

  const commitRename = () => {
    if (!chat) {
      setEditing(false);
      return;
    }
    const title = editValue.trim();
    if (title && title !== chat.title) {
      rename.mutate({ chatId: chat.id, title });
    }
    setEditing(false);
  };

  const onDelete = () => {
    if (!chat) return;
    if (confirm("Delete this chat?")) {
      remove.mutate(chat.id, {
        onSuccess: () => navigate("/chat"),
      });
    }
  };

  if (!chat) {
    return (
      <header className="flex h-12 shrink-0 items-center border-b px-4">
        <span className="text-sm font-semibold">New chat</span>
      </header>
    );
  }

  return (
    <header className="flex h-12 shrink-0 items-center border-b px-4">
      {editing ? (
        <Input
          autoFocus
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") setEditing(false);
          }}
          className="h-8 max-w-sm"
        />
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold hover:bg-secondary transition-colors"
              aria-label="Chat options"
            >
              {chat.starred && (
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              )}
              <span className="truncate max-w-[60vw] sm:max-w-md">{chat.title}</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => star.mutate(chat.id)}>
              <Star
                className={cn(
                  "h-4 w-4",
                  chat.starred ? "fill-amber-400 text-amber-500" : "",
                )}
              />
              {chat.starred ? "Unstar" : "Star"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={startRename}>
              <Pencil className="h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDelete} className="text-destructive">
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl bg-primary text-primary-foreground px-4 py-2.5 text-sm whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="bg-accent text-accent-foreground">
          <Bot className="h-4 w-4" />
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="mb-1 text-xs font-semibold text-muted-foreground">
          BME AI
        </div>
        <div className="markdown text-sm">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}

function EmptyChat() {
  return (
    <div className="flex h-full items-center justify-center p-8">
      <div className="max-w-md text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent">
          <Sparkles className="h-5 w-5 text-accent-foreground" />
        </div>
        <h3 className="mt-4 text-lg font-semibold">Ask the BME AI</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Get explanations, project ideas, report help, or device troubleshooting —
          focused on biomedical engineering and healthcare technology.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Badge variant="muted">General</Badge>
          <Badge variant="muted">Reports</Badge>
          <Badge variant="muted">Devices</Badge>
          <Badge variant="muted">Troubleshooting</Badge>
        </div>
      </div>
    </div>
  );
}
