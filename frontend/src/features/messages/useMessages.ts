import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type DirectMessage, type ThreadDetail, type ThreadSummary } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export const messageKeys = {
  all: ["messages"] as const,
  threads: () => [...messageKeys.all, "threads"] as const,
  thread: (id: string) => [...messageKeys.all, "thread", id] as const,
  threadMessages: (id: string) => [...messageKeys.all, "messages", id] as const,
};

export function useThreadsList() {
  return useQuery<ThreadSummary[]>({
    queryKey: messageKeys.threads(),
    queryFn: () => api.listThreads(),
    refetchInterval: 30_000,
  });
}

export function useThread(threadId: string | null) {
  return useQuery<ThreadDetail>({
    queryKey: threadId ? messageKeys.thread(threadId) : ["messages", "thread", "none"],
    queryFn: () => api.getThread(threadId!),
    enabled: Boolean(threadId),
  });
}

export function useThreadMessages(threadId: string | null) {
  return useQuery<DirectMessage[]>({
    queryKey: threadId ? messageKeys.threadMessages(threadId) : ["messages", "messages", "none"],
    queryFn: () => api.listMessages(threadId!),
    enabled: Boolean(threadId),
  });
}

export function useSendThreadMessage(threadId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.sendThreadMessage(threadId, body),
    onSuccess: (msg) => {
      // Optimistic merge — realtime subscription will dedupe via id check
      qc.setQueryData<DirectMessage[] | undefined>(messageKeys.threadMessages(threadId), (prev) => {
        if (!prev) return [msg];
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      void qc.invalidateQueries({ queryKey: messageKeys.threads() });
    },
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (threadId: string) => api.markThreadRead(threadId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: messageKeys.threads() });
    },
  });
}

export function useOpenDM() {
  return useMutation({
    mutationFn: (peerId: string) => api.openDM(peerId),
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; member_ids: string[] }) => api.createGroup(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: messageKeys.threads() });
    },
  });
}

/** Subscribe to realtime INSERTs on direct_messages for the active thread. */
export function useRealtimeThread(threadId: string | null) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!threadId || !supabase) return;
    const channel = supabase
      .channel(`direct_messages:${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "direct_messages",
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
          const newMsg = payload.new as DirectMessage;
          qc.setQueryData<DirectMessage[] | undefined>(
            messageKeys.threadMessages(threadId),
            (prev) => {
              if (!prev) return [newMsg];
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            },
          );
          // Update threads list ordering
          void qc.invalidateQueries({ queryKey: messageKeys.threads() });
        },
      )
      .subscribe();

    return () => {
      void supabase!.removeChannel(channel);
    };
  }, [threadId, qc]);
}
