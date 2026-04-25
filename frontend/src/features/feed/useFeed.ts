import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type FeedComment, type FeedPost, type FeedPostKind, type FeedReactionKind } from "@/lib/api";

export const feedKeys = {
  all: ["feed"] as const,
  list: (params?: { kind?: FeedPostKind; tag?: string }) =>
    [...feedKeys.all, "list", params?.kind ?? "all", params?.tag ?? "all"] as const,
  comments: (id: string) => [...feedKeys.all, "comments", id] as const,
};

export function useFeedList(params?: { kind?: FeedPostKind; tag?: string }) {
  return useQuery<FeedPost[]>({
    queryKey: feedKeys.list(params),
    queryFn: () => api.listFeed(params),
  });
}

export function useFeedComments(postId: string | null) {
  return useQuery<FeedComment[]>({
    queryKey: postId ? feedKeys.comments(postId) : ["feed", "comments", "none"],
    queryFn: () => api.listFeedComments(postId!),
    enabled: Boolean(postId),
  });
}

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createFeedPost,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: feedKeys.all });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteFeedPost(id),
    onSuccess: (_data, id) => {
      qc.setQueriesData<FeedPost[] | undefined>({ queryKey: feedKeys.all }, (prev) =>
        Array.isArray(prev) ? prev.filter((p) => p.id !== id) : prev,
      );
    },
  });
}

export function useReactPost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, kind }: { postId: string; kind: FeedReactionKind }) =>
      api.reactFeedPost(postId, kind),
    onSuccess: (data, { postId }) => {
      // Locally adjust counters & user state in any cached feed list
      qc.setQueriesData<FeedPost[] | undefined>({ queryKey: feedKeys.all }, (prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((p) => {
          if (p.id !== postId) return p;
          const reactions = { ...(p.reactions ?? {}) };
          const currentCount = reactions[data.kind] ?? 0;
          reactions[data.kind] = data.active
            ? currentCount + 1
            : Math.max(0, currentCount - 1);
          const myReactions = data.active
            ? Array.from(new Set([...p.my_reactions, data.kind]))
            : p.my_reactions.filter((k) => k !== data.kind);
          return { ...p, reactions, my_reactions: myReactions };
        });
      });
    },
  });
}

export function useAddFeedComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.addFeedComment(postId, body),
    onSuccess: (newComment) => {
      qc.setQueryData<FeedComment[] | undefined>(feedKeys.comments(postId), (prev) =>
        prev ? [...prev, newComment] : [newComment],
      );
      qc.setQueriesData<FeedPost[] | undefined>({ queryKey: feedKeys.all }, (prev) => {
        if (!Array.isArray(prev)) return prev;
        return prev.map((p) =>
          p.id === postId ? { ...p, comments_count: p.comments_count + 1 } : p,
        );
      });
    },
  });
}

export function useDeleteFeedComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: number) => api.deleteFeedComment(commentId),
    onSuccess: (_data, commentId) => {
      qc.setQueryData<FeedComment[] | undefined>(feedKeys.comments(postId), (prev) =>
        prev?.filter((c) => c.id !== commentId),
      );
    },
  });
}
