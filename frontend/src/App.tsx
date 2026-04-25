import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { queryClient } from "@/lib/query";
import { AppShell } from "@/components/shell/AppShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { SignInRoute } from "@/routes/auth/SignInRoute";
import { SignUpRoute } from "@/routes/auth/SignUpRoute";
import { HomeRoute } from "@/routes/HomeRoute";
import { DiscussionsIndexPage } from "@/features/discussions/DiscussionsIndexPage";
import { TopicDetailPage } from "@/features/discussions/TopicDetailPage";
import { ProfileRoute } from "@/routes/ProfileRoute";
import { ChatPage } from "@/features/chat/ChatPage";
import { NotesBrowsePage } from "@/features/notes/NotesBrowsePage";
import { NoteDetailPage } from "@/features/notes/NoteDetailPage";
import { FeedPage } from "@/features/feed/FeedPage";
import { MessagesPage } from "@/features/messages/MessagesPage";

export function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
       <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/signin" element={<SignInRoute />} />
            <Route path="/signup" element={<SignUpRoute />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<HomeRoute />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/chat/:chatId" element={<ChatPage />} />
              <Route path="/notes" element={<NotesBrowsePage />} />
              <Route path="/notes/:noteId" element={<NoteDetailPage />} />
              <Route path="/feed" element={<FeedPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/messages/:threadId" element={<MessagesPage />} />
              <Route path="/discussions" element={<DiscussionsIndexPage />} />
              <Route path="/discussions/:slug" element={<TopicDetailPage />} />
              <Route path="/profile" element={<ProfileRoute />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
          <Toaster richColors position="top-right" />
        </AuthProvider>
       </ThemeProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}
