import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { noteKeys } from "./useNotes";

export function UploadNoteDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Upload className="h-4 w-4" />
          Upload note
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share a study note</DialogTitle>
          <DialogDescription>
            Upload a PDF, DOCX, slides, or markdown file. It will be visible to all BME HUB
            members.
          </DialogDescription>
        </DialogHeader>
        <UploadForm onComplete={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function UploadForm({ onComplete }: { onComplete: () => void }) {
  const { session } = useAuth();
  const qc = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [course, setCourse] = useState("");
  const [semester, setSemester] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !session?.user?.id) {
      toast.error("Not signed in.");
      return;
    }
    if (!file) {
      toast.error("Please select a file.");
      return;
    }
    if (!title.trim()) {
      toast.error("Please add a title.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("Files must be under 25 MB.");
      return;
    }

    setSubmitting(true);
    try {
      const ext = file.name.includes(".") ? file.name.split(".").pop()! : "bin";
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const storagePath = `${session.user.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("notes")
        .upload(storagePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type || `application/${ext}`,
        });
      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const tags = tagsInput
        .split(/[,\n]/)
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean);

      await api.createNote({
        title: title.trim(),
        description: description.trim() || undefined,
        course: course.trim() || undefined,
        semester: semester.trim() || undefined,
        tags,
        storage_path: storagePath,
        file_type: file.type || ext,
        size_bytes: file.size,
      });

      toast.success("Note uploaded.");
      void qc.invalidateQueries({ queryKey: noteKeys.list() });
      onComplete();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Upload failed.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1.5">
        <label className="text-sm font-medium">File</label>
        <Input
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.md,.txt,image/*"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            setFile(f);
            if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ""));
          }}
          required
        />
        <p className="text-xs text-muted-foreground">
          PDF, DOCX, slides, markdown, or text. Max 25 MB.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Title</label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. ECG signal acquisition basics"
          required
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Description</label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief overview, what this covers, who it's for…"
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Course</label>
          <Input
            value={course}
            onChange={(e) => setCourse(e.target.value)}
            placeholder="e.g. Bioinstrumentation"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Semester</label>
          <Input
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            placeholder="e.g. Year 3 Sem 1"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Tags</label>
        <Input
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="ecg, biosignals, instrumentation (comma-separated)"
        />
      </div>

      <DialogFooter>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Uploading…" : "Upload note"}
        </Button>
      </DialogFooter>
    </form>
  );
}
