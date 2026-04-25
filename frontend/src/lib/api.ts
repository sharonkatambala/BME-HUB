import { supabase } from "./supabase";

function apiBaseUrl(): string {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (fromEnv) {
    const normalized = fromEnv.replace(/\/$/, "");
    try {
      const url = new URL(normalized);
      if (url.pathname === "" || url.pathname === "/") {
        return `${normalized}/api`;
      }
    } catch {
      /* relative paths like "/api" are fine */
    }
    return normalized;
  }
  if (import.meta.env.DEV) return "/api";
  return "";
}

const API_BASE = apiBaseUrl();

export function isApiConfigured(): boolean {
  return Boolean(API_BASE);
}

async function buildHeaders(extra?: HeadersInit): Promise<Headers> {
  const headers = new Headers(extra);
  headers.set("Content-Type", "application/json");
  if (supabase) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers.set("Authorization", `Bearer ${session.access_token}`);
    }
  }
  return headers;
}

async function request<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  if (!API_BASE) {
    throw new Error(
      "API URL is not configured. Set VITE_API_BASE_URL in Vercel (or frontend/.env) to your backend, e.g. https://your-api.example.com/api",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: await buildHeaders(options.headers),
    });
  } catch {
    throw new Error(
      `Could not reach the API at ${API_BASE}. Check that the backend is live and VITE_API_BASE_URL is correct.`,
    );
  }

  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const detail =
      (payload as { detail?: string; message?: string } | null)?.detail ??
      (payload as { message?: string } | null)?.message ??
      `Request failed (${response.status})`;
    throw new Error(detail);
  }
  return payload as T;
}

// ---------- Types ----------
export type ChatMode = "general" | "report" | "device" | "troubleshoot";

export interface ChatSummary {
  id: string;
  title: string;
  mode: ChatMode;
  preview: string | null;
  starred: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface ChatMessage {
  id?: string | null;
  role: "user" | "assistant";
  content: string;
  created_at?: string | null;
}

export interface ChatDetailResponse {
  chat: ChatSummary;
  messages: ChatMessage[];
}

export interface ChatResponse {
  chat: ChatSummary;
  assistant_message: ChatMessage;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  role_label: string;
  avatar_label: string;
  university: string | null;
  bio: string | null;
  year_of_study: string | null;
  specialization: string | null;
  avatar_url: string | null;
}

export interface CommunityPost {
  id: number;
  room: "discussion" | "expert_qna";
  user_id: string;
  user_name: string;
  user_role: string;
  avatar_label: string;
  content: string;
  created_at: string;
}

export interface NoteOwner {
  id: string;
  full_name: string;
  avatar_label?: string;
  avatar_url?: string | null;
  university?: string | null;
}

export interface Note {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  course: string | null;
  semester: string | null;
  tags: string[];
  storage_path: string;
  file_type: string | null;
  size_bytes: number;
  download_count: number;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
  owner: NoteOwner;
  like_count: number;
  liked_by_me: boolean;
  saved_by_me: boolean;
  comments_count: number;
  download_url: string | null;
}

export interface NoteComment {
  id: number;
  note_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author: NoteOwner;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface NoteQuiz {
  note_id: string;
  questions: QuizQuestion[];
}

export type FeedPostKind = "text" | "image" | "link" | "question";
export type FeedReactionKind = "like" | "love" | "insight" | "curious";

export interface FeedPost {
  id: string;
  author_id: string;
  kind: FeedPostKind;
  body: string;
  media_paths: string[];
  media_urls: string[];
  link_url: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  author: NoteOwner;
  reactions: Partial<Record<FeedReactionKind, number>>;
  my_reactions: FeedReactionKind[];
  comments_count: number;
}

export interface FeedComment {
  id: number;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  author: NoteOwner;
}

export type ThreadKind = "dm" | "group" | "project";

export interface ThreadMember {
  thread_id: string;
  user_id: string;
  joined_at?: string | null;
  last_read_at: string | null;
  profile: NoteOwner;
}

export interface DirectMessage {
  id: number;
  thread_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface ThreadSummary {
  id: string;
  kind: ThreadKind;
  title: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  members: ThreadMember[];
  last_message: { id: number; sender_id: string; body: string; created_at: string } | null;
  unread_count: number;
}

export interface ThreadDetail {
  id: string;
  kind: ThreadKind;
  title: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  members: ThreadMember[];
}

// ---------- API ----------
export const api = {
  getMe: () => request<{ profile: Profile }>("/auth/me"),
  updateMe: (payload: Partial<{
    full_name: string;
    university: string;
    bio: string;
    year_of_study: string;
    specialization: string;
    avatar_url: string;
  }>) =>
    request<{ profile: Profile }>("/auth/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  listChats: () => request<ChatSummary[]>("/chats"),
  getChat: (chatId: string) => request<ChatDetailResponse>(`/chats/${chatId}`),
  updateChat: (chatId: string, title: string) =>
    request<ChatSummary>(`/chats/${chatId}`, {
      method: "PUT",
      body: JSON.stringify({ title }),
    }),
  toggleStar: (chatId: string) =>
    request<ChatSummary>(`/chats/${chatId}/star`, { method: "POST" }),
  deleteChat: (chatId: string) =>
    request<{ success: boolean }>(`/chats/${chatId}`, { method: "DELETE" }),

  sendMessage: (payload: { chat_id?: string | null; message: string; mode: ChatMode }) =>
    request<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** Ephemeral one-shot AI call for the slide-over panel — does NOT persist to recents. */
  sendInlineMessage: (payload: {
    history: { role: "user" | "assistant"; content: string }[];
    message: string;
  }) =>
    request<{ content: string }>("/chat/inline", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getCommunityPosts: (room: "discussion" | "expert_qna") =>
    request<CommunityPost[]>(`/community/${room}`),
  createCommunityPost: (payload: { room: string; content: string }) =>
    request<CommunityPost>("/community/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Notes
  listNotes: () => request<Note[]>("/notes"),
  listSavedNotes: () => request<Note[]>("/notes/saved"),
  getNote: (noteId: string) => request<Note>(`/notes/${noteId}`),
  createNote: (payload: {
    title: string;
    description?: string;
    course?: string;
    semester?: string;
    tags: string[];
    storage_path: string;
    file_type?: string;
    size_bytes: number;
  }) =>
    request<Note>("/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteNote: (noteId: string) =>
    request<{ success: boolean }>(`/notes/${noteId}`, { method: "DELETE" }),
  toggleNoteLike: (noteId: string) =>
    request<{ liked: boolean; like_count: number }>(`/notes/${noteId}/like`, { method: "POST" }),
  toggleNoteSave: (noteId: string) =>
    request<{ saved: boolean }>(`/notes/${noteId}/save`, { method: "POST" }),
  incrementNoteDownload: (noteId: string) =>
    request<{ download_count: number }>(`/notes/${noteId}/download`, { method: "POST" }),
  listNoteComments: (noteId: string) => request<NoteComment[]>(`/notes/${noteId}/comments`),
  addNoteComment: (noteId: string, body: string) =>
    request<NoteComment>(`/notes/${noteId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  deleteNoteComment: (commentId: number) =>
    request<{ success: boolean }>(`/notes/comments/${commentId}`, { method: "DELETE" }),
  summarizeNote: (noteId: string, sourceText?: string) =>
    request<Note>(`/notes/${noteId}/summarize`, {
      method: "POST",
      body: JSON.stringify({ source_text: sourceText ?? null }),
    }),
  quizNote: (noteId: string, payload?: { source_text?: string; n_questions?: number }) =>
    request<NoteQuiz>(`/notes/${noteId}/quiz`, {
      method: "POST",
      body: JSON.stringify({
        source_text: payload?.source_text ?? null,
        n_questions: payload?.n_questions ?? 5,
      }),
    }),

  // Community Feed
  listFeed: (params?: { kind?: FeedPostKind; tag?: string }) => {
    const query: string[] = [];
    if (params?.kind) query.push(`kind=${encodeURIComponent(params.kind)}`);
    if (params?.tag) query.push(`tag=${encodeURIComponent(params.tag)}`);
    return request<FeedPost[]>(`/feed${query.length ? `?${query.join("&")}` : ""}`);
  },
  topicCounts: (tags: string[]) =>
    request<Record<string, number>>(
      `/feed/topic-counts?tags=${encodeURIComponent(tags.join(","))}`,
    ),
  getFeedPost: (id: string) => request<FeedPost>(`/feed/${id}`),
  createFeedPost: (payload: {
    kind: FeedPostKind;
    body: string;
    media_paths?: string[];
    link_url?: string | null;
    tags?: string[];
  }) =>
    request<FeedPost>("/feed", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteFeedPost: (id: string) =>
    request<{ success: boolean }>(`/feed/${id}`, { method: "DELETE" }),
  reactFeedPost: (id: string, kind: FeedReactionKind) =>
    request<{ kind: FeedReactionKind; active: boolean }>(`/feed/${id}/react`, {
      method: "POST",
      body: JSON.stringify({ kind }),
    }),
  listFeedComments: (id: string) => request<FeedComment[]>(`/feed/${id}/comments`),
  addFeedComment: (id: string, body: string) =>
    request<FeedComment>(`/feed/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  deleteFeedComment: (commentId: number) =>
    request<{ success: boolean }>(`/feed/comments/${commentId}`, { method: "DELETE" }),

  // Messaging
  listThreads: () => request<ThreadSummary[]>("/messages/threads"),
  getThread: (threadId: string) => request<ThreadDetail>(`/messages/threads/${threadId}`),
  listMessages: (threadId: string) =>
    request<DirectMessage[]>(`/messages/threads/${threadId}/messages`),
  sendThreadMessage: (threadId: string, body: string) =>
    request<DirectMessage>(`/messages/threads/${threadId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  markThreadRead: (threadId: string) =>
    request<{ success: boolean }>(`/messages/threads/${threadId}/read`, { method: "POST" }),
  openDM: (peerId: string) =>
    request<{ id: string; kind: ThreadKind }>("/messages/dm", {
      method: "POST",
      body: JSON.stringify({ peer_id: peerId }),
    }),
  createGroup: (payload: { title: string; member_ids: string[] }) =>
    request<{ id: string; kind: ThreadKind }>("/messages/groups", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  searchUsers: (query: string) =>
    request<NoteOwner[]>(`/messages/users/search?q=${encodeURIComponent(query)}`),
};
