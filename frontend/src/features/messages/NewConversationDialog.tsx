import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Users, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { api, type NoteOwner } from "@/lib/api";
import { useCreateGroup, useOpenDM } from "./useMessages";
import { initialsOf } from "@/lib/utils";
import { toast } from "sonner";

export function NewConversationDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </DialogTrigger>
      <DialogContent>
        <Inner onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Inner({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"dm" | "group">("dm");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NoteOwner[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<NoteOwner[]>([]);
  const [groupTitle, setGroupTitle] = useState("");

  const openDm = useOpenDM();
  const createGroup = useCreateGroup();

  // Debounced search
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const users = await api.searchUsers(q);
        if (!cancelled) setResults(users);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const visibleResults = useMemo(
    () => results.filter((u) => !selected.some((s) => s.id === u.id)),
    [results, selected],
  );

  const onPickUser = async (user: NoteOwner) => {
    if (mode === "dm") {
      try {
        const thread = await openDm.mutateAsync(user.id);
        toast.success(`Opened chat with ${user.full_name}`);
        navigate(`/messages/${thread.id}`);
        onClose();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to open DM.");
      }
    } else {
      setSelected((prev) => [...prev, user]);
    }
    setQuery("");
  };

  const onCreateGroup = async () => {
    if (!groupTitle.trim()) {
      toast.error("Add a group title.");
      return;
    }
    if (selected.length === 0) {
      toast.error("Pick at least one member.");
      return;
    }
    try {
      const thread = await createGroup.mutateAsync({
        title: groupTitle.trim(),
        member_ids: selected.map((s) => s.id),
      });
      toast.success("Group created.");
      navigate(`/messages/${thread.id}`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create group.");
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{mode === "dm" ? "New direct message" : "New group chat"}</DialogTitle>
        <DialogDescription>
          {mode === "dm"
            ? "Search for a peer by name or university to start a 1:1 chat."
            : "Pick a title and add members to start a group conversation."}
        </DialogDescription>
      </DialogHeader>

      <div className="flex items-center gap-1 rounded-md bg-secondary p-0.5 w-fit">
        <button
          onClick={() => setMode("dm")}
          className={`rounded px-3 py-1 text-xs font-medium ${mode === "dm" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
        >
          Direct message
        </button>
        <button
          onClick={() => setMode("group")}
          className={`rounded px-3 py-1 text-xs font-medium ${mode === "group" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
        >
          <Users className="inline h-3.5 w-3.5 mr-1" />
          Group
        </button>
      </div>

      {mode === "group" && (
        <div className="space-y-2">
          <Input
            placeholder="Group title (e.g. Year 3 Bioinstrumentation)"
            value={groupTitle}
            onChange={(e) => setGroupTitle(e.target.value)}
          />
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {selected.map((s) => (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-1 text-xs"
                >
                  {s.full_name}
                  <button
                    onClick={() =>
                      setSelected((prev) => prev.filter((p) => p.id !== s.id))
                    }
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by name or university…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="max-h-72 overflow-y-auto space-y-1">
        {loading ? (
          <div className="p-4 text-xs text-muted-foreground">Searching…</div>
        ) : visibleResults.length === 0 ? (
          <div className="p-4 text-xs text-muted-foreground">
            {query.trim() ? "No matches." : "Type a name or university to search."}
          </div>
        ) : (
          visibleResults.map((u) => (
            <button
              key={u.id}
              onClick={() => onPickUser(u)}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-accent transition-colors"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-[10px]">
                  {u.avatar_label ?? initialsOf(u.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{u.full_name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {u.university ?? ""}
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      {mode === "group" && (
        <DialogFooter>
          <Button
            onClick={onCreateGroup}
            disabled={createGroup.isPending || selected.length === 0 || !groupTitle.trim()}
          >
            {createGroup.isPending ? "Creating…" : "Create group"}
          </Button>
        </DialogFooter>
      )}
    </>
  );
}
