import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChatList } from "./ChatList";
import { ChatThread } from "./ChatThread";
import { ChatComposer } from "./ChatComposer";
import { useChatDetail, useSendMessage } from "./useChats";
import type { ChatMode } from "@/lib/api";

export function ChatPage() {
  const params = useParams<{ chatId?: string }>();
  const navigate = useNavigate();
  const activeChatId = params.chatId ?? null;

  const [mode, setMode] = useState<ChatMode>("general");
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const { data: detail, isLoading } = useChatDetail(activeChatId);
  const send = useSendMessage();

  // Reflect persisted mode when switching chats
  useEffect(() => {
    if (detail?.chat?.mode) setMode(detail.chat.mode);
  }, [detail?.chat?.id, detail?.chat?.mode]);

  const handleSend = async (text: string) => {
    setPendingPrompt(text);
    try {
      const response = await send.mutateAsync({
        chat_id: activeChatId,
        message: text,
        mode,
      });
      // Cache is already populated by the mutation's onSuccess, so navigating
      // immediately reads from cache (no empty/white re-render).
      if (!activeChatId) {
        navigate(`/chat/${response.chat.id}`, { replace: false });
      }
      // Clear the optimistic prompt only after we know real data is in place.
      setPendingPrompt(null);
    } catch {
      setPendingPrompt(null);
    }
  };

  return (
    // h-full + overflow-hidden pins the chat to its parent's height so the
    // composer never gets pushed off-screen by tall message lists.
    <div className="flex h-full overflow-hidden">
      <ChatList
        activeChatId={activeChatId}
        onPick={(id) => navigate(`/chat/${id}`)}
        onNewChat={() => navigate("/chat")}
      />
      <div className="flex flex-1 min-w-0 min-h-0 flex-col">
        <ChatThread
          chat={detail?.chat ?? null}
          messages={detail?.messages ?? []}
          mode={mode}
          pending={send.isPending}
          pendingPrompt={pendingPrompt ?? undefined}
          isEmpty={!activeChatId && !isLoading}
        />
        <ChatComposer
          mode={mode}
          onModeChange={setMode}
          onSend={(t) => void handleSend(t)}
          disabled={send.isPending}
        />
      </div>
    </div>
  );
}
