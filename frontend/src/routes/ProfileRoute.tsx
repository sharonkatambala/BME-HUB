import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Save, RotateCcw, LogOut, Mail, GraduationCap, MapPin } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { api, type Profile } from "@/lib/api";
import { initialsOf } from "@/lib/utils";

interface DraftProfile {
  full_name: string;
  university: string;
  year_of_study: string;
  specialization: string;
  bio: string;
  avatar_url: string;
}

function profileToDraft(p: Profile): DraftProfile {
  return {
    full_name: p.full_name ?? "",
    university: p.university ?? "",
    year_of_study: p.year_of_study ?? "",
    specialization: p.specialization ?? "",
    bio: p.bio ?? "",
    avatar_url: p.avatar_url ?? "",
  };
}

export function ProfileRoute() {
  const { profile, signOut, refreshProfile } = useAuth();
  const [draft, setDraft] = useState<DraftProfile | null>(null);
  const [baseline, setBaseline] = useState<DraftProfile | null>(null);
  const [saving, setSaving] = useState(false);

  // Initialize once when the profile first arrives.
  // We deliberately don't re-sync on subsequent profile changes so the user's
  // in-flight edits aren't clobbered by a background refresh.
  useEffect(() => {
    if (!profile) return;
    if (draft && baseline) return;
    const next = profileToDraft(profile);
    setDraft(next);
    setBaseline(next);
  }, [profile, draft, baseline]);

  const isDirty = useMemo(() => {
    if (!draft || !baseline) return false;
    return (
      draft.full_name !== baseline.full_name ||
      draft.university !== baseline.university ||
      draft.year_of_study !== baseline.year_of_study ||
      draft.specialization !== baseline.specialization ||
      draft.bio !== baseline.bio ||
      draft.avatar_url !== baseline.avatar_url
    );
  }, [draft, baseline]);

  if (!profile || !draft || !baseline) {
    return (
      <div className="container max-w-3xl py-10">
        <div className="text-sm text-muted-foreground animate-pulse">Loading profile…</div>
      </div>
    );
  }

  const onChange = <K extends keyof DraftProfile>(key: K, value: DraftProfile[K]) =>
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.full_name.trim()) {
      toast.error("Full name cannot be empty.");
      return;
    }
    if (!draft.university.trim()) {
      toast.error("University cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      await api.updateMe({
        full_name: draft.full_name.trim(),
        university: draft.university.trim(),
        year_of_study: draft.year_of_study.trim(),
        specialization: draft.specialization.trim(),
        bio: draft.bio.trim(),
        avatar_url: draft.avatar_url.trim(),
      });
      // Refresh the auth context profile so other parts of the app
      // (topbar avatar, dropdown name, home greeting) update immediately.
      await refreshProfile();
      // Reset the dirty baseline now that the server has accepted our edits.
      setBaseline(draft);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const onDiscard = () => {
    setDraft(baseline);
    toast.info("Discarded changes.");
  };

  // Live preview values
  const preview = {
    name: draft.full_name.trim() || "Your name",
    university: draft.university.trim(),
    year: draft.year_of_study.trim(),
    specialization: draft.specialization.trim(),
    bio: draft.bio.trim(),
    avatar: draft.avatar_url.trim(),
    initials:
      initialsOf(draft.full_name.trim() || profile.full_name) || profile.avatar_label,
  };

  return (
    <div className="container max-w-3xl py-8 lg:py-10 space-y-6">
      {/* Live preview hero */}
      <Card className="overflow-hidden">
        <div className="relative h-28 bg-gradient-to-br from-primary via-cyan-600 to-emerald-500">
          <div className="absolute inset-0 gradient-mesh opacity-50" />
        </div>
        <CardContent className="-mt-12 space-y-4 pb-6">
          <div className="flex items-end justify-between gap-4">
            <Avatar className="h-24 w-24 border-4 border-card shadow-elevation-medium">
              {preview.avatar && <AvatarImage src={preview.avatar} alt={preview.name} />}
              <AvatarFallback className="bg-gradient-to-br from-primary to-cyan-600 text-primary-foreground text-xl font-semibold">
                {preview.initials}
              </AvatarFallback>
            </Avatar>
            {isDirty && (
              <Badge variant="muted" className="mb-2">
                Unsaved changes
              </Badge>
            )}
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">{preview.name}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate">{profile.email}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {preview.university && (
                <Badge>
                  <MapPin className="h-3 w-3" />
                  {preview.university}
                </Badge>
              )}
              {preview.year && (
                <Badge variant="muted">
                  <GraduationCap className="h-3 w-3" />
                  {preview.year}
                </Badge>
              )}
              {preview.specialization && (
                <Badge variant="muted">{preview.specialization}</Badge>
              )}
            </div>
            {preview.bio && (
              <p className="pt-2 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                {preview.bio}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Edit profile</CardTitle>
          <CardDescription>
            Your name, university, year, and specialization help peers find you.
            Visible to other students in BME HUB.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required>
                <Input
                  value={draft.full_name}
                  onChange={(e) => onChange("full_name", e.target.value)}
                  placeholder="Your full name"
                  required
                />
              </Field>
              <Field label="University" required>
                <Input
                  value={draft.university}
                  onChange={(e) => onChange("university", e.target.value)}
                  placeholder="e.g. University of Nairobi"
                  required
                />
              </Field>
              <Field label="Year of study">
                <Input
                  value={draft.year_of_study}
                  onChange={(e) => onChange("year_of_study", e.target.value)}
                  placeholder="e.g. Year 3"
                />
              </Field>
              <Field label="Specialization">
                <Input
                  value={draft.specialization}
                  onChange={(e) => onChange("specialization", e.target.value)}
                  placeholder="e.g. Medical imaging"
                />
              </Field>
            </div>

            <Field
              label="Avatar URL"
              hint="Paste a public image URL (e.g. from Imgur, GitHub avatar). Live preview above."
            >
              <Input
                value={draft.avatar_url}
                onChange={(e) => onChange("avatar_url", e.target.value)}
                placeholder="https://…"
                inputMode="url"
                type="url"
              />
            </Field>

            <Field label="Bio">
              <Textarea
                value={draft.bio}
                onChange={(e) =>
                  onChange("bio", e.target.value.slice(0, 600))
                }
                placeholder="A short intro — interests, projects, research areas, languages…"
                rows={4}
              />
              <div className="text-right text-[11px] text-muted-foreground">
                {draft.bio.length}/600
              </div>
            </Field>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={onDiscard}
                disabled={!isDirty || saving}
              >
                <RotateCcw className="h-4 w-4" />
                Discard
              </Button>
              <Button type="submit" disabled={saving || !isDirty}>
                <Save className="h-4 w-4" />
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Account actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
          <CardDescription>Sign out from this device.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            Signed in as <strong className="text-foreground">{profile.email}</strong>
          </div>
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
