import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Note, type NoteComment } from "@/lib/api";

export const noteKeys = {
  all: ["notes"] as const,
  list: () => [...noteKeys.all, "list"] as const,
  saved: () => [...noteKeys.all, "saved"] as const,
  detail: (id: string) => [...noteKeys.all, "detail", id] as const,
  comments: (id: string) => [...noteKeys.all, "comments", id] as const,
};

export function useNotesList() {
  return useQuery<Note[]>({ queryKey: noteKeys.list(), queryFn: () => api.listNotes() });
}

export function useSavedNotes() {
  return useQuery<Note[]>({ queryKey: noteKeys.saved(), queryFn: () => api.listSavedNotes() });
}

export function useNote(id: string | null | undefined) {
  return useQuery<Note>({
    queryKey: id ? noteKeys.detail(id) : ["notes", "detail", "none"],
    queryFn: () => api.getNote(id!),
    enabled: Boolean(id),
  });
}

export function useNoteComments(id: string | null | undefined) {
  return useQuery<NoteComment[]>({
    queryKey: id ? noteKeys.comments(id) : ["notes", "comments", "none"],
    queryFn: () => api.listNoteComments(id!),
    enabled: Boolean(id),
  });
}

export function useToggleNoteLike() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => api.toggleNoteLike(noteId),
    onSuccess: (data, noteId) => {
      qc.setQueryData<Note | undefined>(noteKeys.detail(noteId), (prev) =>
        prev ? { ...prev, liked_by_me: data.liked, like_count: data.like_count } : prev,
      );
      qc.setQueryData<Note[] | undefined>(noteKeys.list(), (prev) =>
        prev?.map((n) =>
          n.id === noteId ? { ...n, liked_by_me: data.liked, like_count: data.like_count } : n,
        ),
      );
    },
  });
}

export function useToggleNoteSave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => api.toggleNoteSave(noteId),
    onSuccess: (data, noteId) => {
      qc.setQueryData<Note | undefined>(noteKeys.detail(noteId), (prev) =>
        prev ? { ...prev, saved_by_me: data.saved } : prev,
      );
      qc.setQueryData<Note[] | undefined>(noteKeys.list(), (prev) =>
        prev?.map((n) => (n.id === noteId ? { ...n, saved_by_me: data.saved } : n)),
      );
      void qc.invalidateQueries({ queryKey: noteKeys.saved() });
    },
  });
}

export function useAddNoteComment(noteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.addNoteComment(noteId, body),
    onSuccess: (newComment) => {
      qc.setQueryData<NoteComment[] | undefined>(noteKeys.comments(noteId), (prev) =>
        prev ? [...prev, newComment] : [newComment],
      );
      qc.setQueryData<Note | undefined>(noteKeys.detail(noteId), (prev) =>
        prev ? { ...prev, comments_count: prev.comments_count + 1 } : prev,
      );
    },
  });
}

export function useDeleteNoteComment(noteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: number) => api.deleteNoteComment(commentId),
    onSuccess: (_data, commentId) => {
      qc.setQueryData<NoteComment[] | undefined>(noteKeys.comments(noteId), (prev) =>
        prev?.filter((c) => c.id !== commentId),
      );
      qc.setQueryData<Note | undefined>(noteKeys.detail(noteId), (prev) =>
        prev ? { ...prev, comments_count: Math.max(0, prev.comments_count - 1) } : prev,
      );
    },
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => api.deleteNote(noteId),
    onSuccess: (_data, noteId) => {
      qc.setQueryData<Note[] | undefined>(noteKeys.list(), (prev) =>
        prev?.filter((n) => n.id !== noteId),
      );
    },
  });
}

export function useSummarizeNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ noteId, sourceText }: { noteId: string; sourceText?: string }) =>
      api.summarizeNote(noteId, sourceText),
    onSuccess: (note) => {
      qc.setQueryData(noteKeys.detail(note.id), note);
    },
  });
}

export function useIncrementDownload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => api.incrementNoteDownload(noteId),
    onSuccess: (data, noteId) => {
      qc.setQueryData<Note | undefined>(noteKeys.detail(noteId), (prev) =>
        prev ? { ...prev, download_count: data.download_count } : prev,
      );
      qc.setQueryData<Note[] | undefined>(noteKeys.list(), (prev) =>
        prev?.map((n) =>
          n.id === noteId ? { ...n, download_count: data.download_count } : n,
        ),
      );
    },
  });
}
