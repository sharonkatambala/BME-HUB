import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ChatDetailResponse, type ChatMode, type ChatResponse, type ChatSummary } from "@/lib/api";

export const chatKeys = {
  all: ["chats"] as const,
  list: () => [...chatKeys.all, "list"] as const,
  detail: (id: string) => [...chatKeys.all, "detail", id] as const,
};

export function useChatsList() {
  return useQuery<ChatSummary[]>({
    queryKey: chatKeys.list(),
    queryFn: () => api.listChats(),
  });
}

export function useChatDetail(chatId: string | null) {
  return useQuery<ChatDetailResponse>({
    queryKey: chatId ? chatKeys.detail(chatId) : ["chats", "detail", "none"],
    queryFn: () => api.getChat(chatId!),
    enabled: Boolean(chatId),
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation<
    ChatResponse,
    Error,
    { chat_id?: string | null; message: string; mode: ChatMode }
  >({
    mutationFn: (payload) => api.sendMessage(payload),
    onSuccess: (data, variables) => {
      const chatId = variables.chat_id ?? data.chat.id;
      const userMessage = {
        role: "user" as const,
        content: variables.message,
        created_at: new Date().toISOString(),
      };

      // Populate the detail cache for this chat. For NEW chats we initialize fresh
      // (so the post-navigate render reads cached data instead of refetching from
      // an empty state — that empty render was the "white flash"). For existing
      // chats we append the new pair to the existing messages.
      qc.setQueryData<ChatDetailResponse>(chatKeys.detail(chatId), (prev) => ({
        chat: data.chat,
        messages: prev
          ? [...prev.messages, userMessage, data.assistant_message]
          : [userMessage, data.assistant_message],
      }));

      // Refresh recents list (preview / order may have changed)
      void qc.invalidateQueries({ queryKey: chatKeys.list() });
    },
  });
}

export function useToggleStar() {
  const qc = useQueryClient();
  return useMutation<ChatSummary, Error, string>({
    mutationFn: (chatId) => api.toggleStar(chatId),
    onSuccess: (chat) => {
      qc.setQueryData<ChatSummary[] | undefined>(chatKeys.list(), (prev) =>
        prev?.map((c) => (c.id === chat.id ? chat : c)),
      );
    },
  });
}

export function useRenameChat() {
  const qc = useQueryClient();
  return useMutation<ChatSummary, Error, { chatId: string; title: string }>({
    mutationFn: ({ chatId, title }) => api.updateChat(chatId, title),
    onSuccess: (chat) => {
      qc.setQueryData<ChatSummary[] | undefined>(chatKeys.list(), (prev) =>
        prev?.map((c) => (c.id === chat.id ? chat : c)),
      );
    },
  });
}

export function useDeleteChat() {
  const qc = useQueryClient();
  return useMutation<{ success: boolean }, Error, string>({
    mutationFn: (chatId) => api.deleteChat(chatId),
    onSuccess: (_data, chatId) => {
      qc.setQueryData<ChatSummary[] | undefined>(chatKeys.list(), (prev) =>
        prev?.filter((c) => c.id !== chatId),
      );
    },
  });
}
