# BME HUB — Security & RLS audit

A snapshot of the authorization model after the Phase-1 build (Notes, Feed, Messaging, Profiles).
**Re-read this before adding new tables.** The pattern is simple:

- **Public-readable tables** use `select using (true)` — anyone signed in can read.
- **Owner-write tables** use `auth.uid() = <owner_column>` on insert/update/delete.
- **Member-only tables** check membership via a join (e.g. `direct_messages` joins `thread_members`).
- **Storage** scopes user uploads under `{user_id}/…` so RLS can match the folder against `auth.uid()`.

## Tables and policies

| Table | Read | Insert | Update | Delete |
|---|---|---|---|---|
| `profiles` | public (`true`) | own (`auth.uid() = id`) | own | n/a |
| `chats` | own | own | own | own |
| `messages` (chat) | own | own | n/a | own |
| `community_posts` (legacy) | public | own | n/a | n/a |
| `notes` | public | own (`owner_id`) | own | own |
| `note_likes` | public (count) | own | n/a | own |
| `note_saves` | own | own | n/a | own |
| `note_comments` | public | own | n/a | own |
| `feed_posts` | public | own (`author_id`) | own | own |
| `feed_reactions` | public | own | n/a | own |
| `feed_comments` | public | own | n/a | own |
| `follows` | public | own (`follower_id`) | n/a | own |
| `threads` | members | self-create | members | n/a |
| `thread_members` | self & co-members | self | own | own |
| `direct_messages` | members of thread | members of thread | n/a | own |

## Storage buckets

| Bucket | Read | Insert | Update | Delete |
|---|---|---|---|---|
| `notes` | public | authenticated, scoped to `{auth.uid()}/…` | own folder | own folder |
| `feed`  | public | authenticated, scoped to `{auth.uid()}/…` | n/a | own folder |

## Backend rate limits (in-memory, per-IP, per-prefix)

| Path prefix | Limit | Window |
|---|---|---|
| `/api/chat` | 30 req | 60 s |
| `/api/notes/summarize` | 10 req | 60 s |
| `/api/notes` | 60 req | 60 s |
| `/api/feed`  | 60 req | 60 s |
| `/api/messages` | 120 req | 60 s |
| (default) | 300 req | 60 s |

This is process-local. With multiple Render replicas it becomes per-replica — fine
for casual abuse protection, not enough for determined attack. Swap to Redis/Upstash
when you scale beyond one instance.

## Threat model — what we're protecting against

✅ Casual cross-user data access (reading another user's saved/private rows)
✅ Spamming the AI to drain Groq quota
✅ Posting/deleting content as another user
✅ Listing private messages by guessing thread IDs
✅ Uploading to another user's folder

## Known gaps to address before public launch

1. **Email verification gate** — currently unverified accounts can sign in. Add a check in `ProtectedRoute` against `session.user.email_confirmed_at`.
2. **Content moderation** — no automated flagging on feed posts or note comments. Add a pre-insert classifier (Groq `llama-guard`) for posts containing hate, harassment, or illegal content. UI: report button + admin queue.
3. **File-type validation server-side** — frontend filters extensions, but the backend trusts client-supplied `file_type`. Consider verifying mime via storage metadata before listing.
4. **Note download abuse** — we increment download count on click but don't dedupe per-user-per-day.
5. **University claim** — students self-declare their university; no verification. Acceptable for v1, but if you ever need verified roles, add an "edu email" check or admin approval workflow.
6. **Per-user limits** — rate limits are per-IP. Authenticated per-user limits are stronger, but require pulling user from JWT in the middleware (currently keyed only on IP).
7. **Audit logs** — no record of who deleted what. For v2, a `audit_log` table with triggers on destructive operations.
8. **Realtime authorisation** — Supabase Realtime respects RLS for `postgres_changes`. Verified for `direct_messages` (membership check). Re-verify if you add Realtime to other tables.

## Operational notes

- All migrations live in `backend/migrations/*.sql`. They are **idempotent** — safe to re-run.
- Run them in this order on a fresh Supabase project (or apply selectively to an existing one):
  1. `supabase/schema.sql` (base)
  2. `backend/migrations/add_starred_column.sql`
  3. `backend/migrations/create_community_posts.sql`
  4. `backend/migrations/extend_profiles_for_bme_hub.sql`
  5. `backend/migrations/notes_hub.sql`
  6. `backend/migrations/community_feed.sql`
  7. `backend/migrations/messaging.sql`
- Storage buckets (`notes`, `feed`) are created automatically by their respective migrations.
- After applying `messaging.sql`, **verify `direct_messages` is in the `supabase_realtime` publication** (Supabase → Database → Replication). The migration tries to add it automatically; if it didn't, the dashboard toggle takes one click.
