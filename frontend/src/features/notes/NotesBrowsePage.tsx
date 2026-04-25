import { useMemo, useState } from "react";
import { Search, BookOpen, Bookmark, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { NoteCard } from "./NoteCard";
import { UploadNoteDialog } from "./UploadNoteDialog";
import { useNotesList, useSavedNotes } from "./useNotes";
import { cn } from "@/lib/utils";

type Tab = "browse" | "trending" | "saved";

export function NotesBrowsePage() {
  const [tab, setTab] = useState<Tab>("browse");
  const [query, setQuery] = useState("");
  const { data: notes = [], isLoading } = useNotesList();
  const { data: saved = [] } = useSavedNotes();

  const trending = useMemo(() => {
    return [...notes]
      .sort(
        (a, b) =>
          b.like_count + b.comments_count + b.download_count -
          (a.like_count + a.comments_count + a.download_count),
      )
      .slice(0, 12);
  }, [notes]);

  const list = tab === "trending" ? trending : tab === "saved" ? saved : notes;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((n) => {
      return (
        n.title.toLowerCase().includes(q) ||
        (n.description ?? "").toLowerCase().includes(q) ||
        (n.course ?? "").toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [list, query]);

  return (
    <div className="container max-w-6xl py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Notes & Resource Hub</h1>
          <p className="text-sm text-muted-foreground">
            Share study notes, get AI summaries, and learn from peers.
          </p>
        </div>
        <UploadNoteDialog />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total notes" value={notes.length} />
        <StatCard label="Saved by you" value={saved.length} />
        <StatCard
          label="Most-downloaded"
          value={notes.reduce((m, n) => Math.max(m, n.download_count), 0)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5">
          <TabBtn active={tab === "browse"} onClick={() => setTab("browse")} icon={BookOpen}>
            All notes
          </TabBtn>
          <TabBtn active={tab === "trending"} onClick={() => setTab("trending")} icon={TrendingUp}>
            Trending
          </TabBtn>
          <TabBtn active={tab === "saved"} onClick={() => setTab("saved")} icon={Bookmark}>
            Saved
          </TabBtn>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, tags, courses…"
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading notes…</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tab === "saved"
                ? "No saved notes yet"
                : tab === "trending"
                ? "Nothing trending yet"
                : "No notes yet"}
            </CardTitle>
            <CardDescription>
              {tab === "saved"
                ? "Bookmark notes to find them here later."
                : "Be the first to share a study note with the community."}
            </CardDescription>
          </CardHeader>
          {tab !== "saved" && (
            <CardContent>
              <UploadNoteDialog />
            </CardContent>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((n) => (
            <NoteCard key={n.id} note={n} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {children}
    </button>
  );
}
