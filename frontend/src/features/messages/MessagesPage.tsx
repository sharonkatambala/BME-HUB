import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Send, MessageSquare, Users } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/lib/auth";
import { cn, formatRelative, initialsOf } from "@/lib/utils";
import {
  useThreadsList,
  useThread,
  useThreadMessages,
  useSendThreadMessage,
  useMarkRead,
  useRealtimeThread,
} from "./useMessages";
import { NewConversationDialog } from "./NewConversationDialog";
import type { ThreadSummary } from "@/lib/api";

export function MessagesPage() {
  const params = useParams<{ threadId?: string }>();
  const navigate = useNavigate();
  const activeId = params.threadId ?? null;
  const { data: threads = [], isLoading } = useThreadsList();

  return (
    <div className="flex h-full">
      <aside className="w-72 shrink-0 border-r bg-card flex flex-col">
        <div className="flex items-center justify-between border-b p-3">
          <div className="text-sm font-semibold">Messages</div>
          <NewConversationDialog />
        </div>
        <ScrollArea className="flex-1 scrollbar-thin">
          {isLoading ? (
            <div className="p-4 text-xs text-muted-foreground">Loading…</div>
          ) : threads.length === 0 ? (
            <div className="p-6 text-center">
              <MessageSquare className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2 text-xs text-muted-foreground">
                No conversations yet. Click <strong>New chat</strong> to message a peer.
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {threads.map((t) => (
                <ThreadRow
                  key={t.id}
                  thread={t}
                  active={t.id === activeId}
                  onPick={() => navigate(`/messages/${t.id}`)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </aside>
      <div className="flex flex-1 min-w-0 flex-col">
        {activeId ? (
          <ThreadPanel threadId={activeId} />
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                Select a conversation or start a new one.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ThreadRow({
  thread,
  active,
  onPick,
}: {
  thread: ThreadSummary;
  active: boolean;
  onPick: () => void;
}) {
  const { profile } = useAuth();
  const peer = useMemo(() => {
    if (thread.kind !== "dm") return null;
    return thread.members.find((m) => m.user_id !== profile?.id)?.profile ?? null;
  }, [thread, profile?.id]);

  const title =
    thread.kind === "dm"
      ? peer?.full_name ?? "Conversation"
      : thread.title ?? "Group chat";

  const subtitle = thread.last_message?.body ?? "No messages yet";

  return (
    <button
      onClick={onPick}
      className={cn(
        "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left transition-colors",
        active ? "bg-accent text-accent-foreground" : "hover:bg-secondary",
      )}
    >
      <Avatar className="h-9 w-9 shrink-0">
        <AvatarFallback>
          {thread.kind === "dm"
            ? peer?.avatar_label ?? initialsOf(peer?.full_name ?? "?")
            : <Users className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <div className="truncate text-sm font-medium">{title}</div>
          {thread.last_message && (
            <div className="ml-auto shrink-0 text-[11px] text-muted-foreground">
              {formatRelative(thread.last_message.created_at)}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
          {thread.unread_count > 0 && (
            <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {thread.unread_count}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function ThreadPanel({ threadId }: { threadId: string }) {
  const { profile } = useAuth();
  const { data: thread } = useThread(threadId);
  const { data: messages = [], isLoading } = useThreadMessages(threadId);
  const send = useSendThreadMessage(threadId);
  const markRead = useMarkRead();
  useRealtimeThread(threadId);

  const [text, setText] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // Mark thread read when opened or when new messages arrive
  useEffect(() => {
    markRead.mutate(threadId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, messages.length]);

  const peer = thread?.kind === "dm"
    ? thread.members.find((m) => m.user_id !== profile?.id)?.profile
    : null;

  const headerTitle =
    thread?.kind === "dm"
      ? peer?.full_name ?? "Direct message"
      : thread?.title ?? "Group chat";

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    send.mutate(body, {
      onSuccess: () => setText(""),
    });
  };

  return (
    <>
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback>
            {thread?.kind === "dm"
              ? peer?.avatar_label ?? initialsOf(peer?.full_name ?? "?")
              : <Users className="h-4 w-4" />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{headerTitle}</div>
          {thread?.kind === "group" && (
            <div className="truncate text-xs text-muted-foreground">
              {thread.members.length} members
            </div>
          )}
          {thread?.kind === "dm" && peer?.university && (
            <div className="truncate text-xs text-muted-foreground">{peer.university}</div>
          )}
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {isLoading ? (
          <div className="text-xs text-muted-foreground">Loading messages…</div>
        ) : messages.length === 0 ? (
          <div className="text-xs text-muted-foreground">
            No messages yet — say hi 👋
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === profile?.id;
            const senderProfile = thread?.members.find((x) => x.user_id === m.sender_id)?.profile;
            return (
              <div key={m.id} className={cn("flex gap-2", mine ? "flex-row-reverse" : "flex-row")}>
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarFallback className="text-[10px]">
                    {senderProfile?.avatar_label ?? initialsOf(senderProfile?.full_name ?? "?")}
                  </AvatarFallback>
                </Avatar>
                <div className={cn("max-w-[70%] space-y-0.5", mine ? "items-end" : "items-start")}>
                  {!mine && thread?.kind === "group" && senderProfile && (
                    <div className="text-[11px] text-muted-foreground px-1">
                      {senderProfile.full_name}
                    </div>
                  )}
                  <div
                    className={cn(
                      "rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap",
                      mine
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-secondary text-secondary-foreground rounded-bl-sm",
                    )}
                  >
                    {m.body}
                  </div>
                  <div className={cn("text-[10px] text-muted-foreground px-1", mine && "text-right")}>
                    {formatRelative(m.created_at)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t bg-background p-3">
        <div className="flex items-end gap-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            rows={1}
            className="min-h-[40px]"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e);
              }
            }}
          />
          <Button type="submit" size="icon" disabled={send.isPending || !text.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </>
  );
}
