from typing import Any
from collections import Counter

from fastapi import HTTPException, status

from app.services.supabase_client import get_supabase_admin


def _profile_for(client, user_id: str) -> dict:
    profile = (
        client.table("profiles")
        .select("id,full_name,avatar_label,avatar_url,university")
        .eq("id", user_id)
        .limit(1)
        .execute()
    )
    return profile.data[0] if profile.data else {"id": user_id, "full_name": "Unknown"}


def _profiles_for(client, user_ids: list[str]) -> dict[str, dict]:
    if not user_ids:
        return {}
    response = (
        client.table("profiles")
        .select("id,full_name,avatar_label,avatar_url,university")
        .in_("id", list(set(user_ids)))
        .execute()
    )
    return {p["id"]: p for p in (response.data or [])}


def _media_urls(client, paths: list[str]) -> list[str]:
    urls = []
    for p in paths or []:
        try:
            urls.append(client.storage.from_("feed").get_public_url(p))
        except Exception:
            pass
    return urls


def _hydrate_post(client, row: dict[str, Any], current_user_id: str | None) -> dict:
    post_id = row["id"]
    reactions = (
        client.table("feed_reactions")
        .select("user_id,kind")
        .eq("post_id", post_id)
        .execute()
    )
    rows = reactions.data or []
    counts = Counter(r["kind"] for r in rows)
    my_reactions = (
        [r["kind"] for r in rows if r["user_id"] == current_user_id] if current_user_id else []
    )
    comments_count = (
        client.table("feed_comments")
        .select("id", count="exact")
        .eq("post_id", post_id)
        .execute()
    ).count or 0
    return {
        **row,
        "author": _profile_for(client, row["author_id"]),
        "reactions": dict(counts),
        "my_reactions": my_reactions,
        "comments_count": comments_count,
        "media_urls": _media_urls(client, row.get("media_paths") or []),
    }


def list_posts(
    current_user_id: str | None,
    *,
    limit: int = 30,
    offset: int = 0,
    kind: str | None = None,
    tag: str | None = None,
) -> list[dict]:
    client = get_supabase_admin()
    query = (
        client.table("feed_posts")
        .select("*")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
    )
    if kind:
        query = query.eq("kind", kind)
    if tag:
        # Postgres array containment via PostgREST: ?tags=cs.{tag}
        query = query.contains("tags", [tag])
    response = query.execute()
    return [_hydrate_post(client, row, current_user_id) for row in (response.data or [])]


def topic_counts(tags: list[str]) -> dict[str, int]:
    """Return a {tag: post_count} map for the given list of tags.

    Used by the Discussions index page to show how active each topic is.
    """
    client = get_supabase_admin()
    out: dict[str, int] = {}
    for tag in tags:
        try:
            resp = (
                client.table("feed_posts")
                .select("id", count="exact")
                .contains("tags", [tag])
                .execute()
            )
            out[tag] = resp.count or 0
        except Exception:
            out[tag] = 0
    return out


def get_post(post_id: str, current_user_id: str | None) -> dict:
    client = get_supabase_admin()
    response = client.table("feed_posts").select("*").eq("id", post_id).limit(1).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    return _hydrate_post(client, response.data[0], current_user_id)


def create_post(
    *,
    author_id: str,
    kind: str,
    body: str,
    media_paths: list[str],
    link_url: str | None,
    tags: list[str],
) -> dict:
    client = get_supabase_admin()
    response = (
        client.table("feed_posts")
        .insert(
            {
                "author_id": author_id,
                "kind": kind,
                "body": body,
                "media_paths": media_paths,
                "link_url": link_url,
                "tags": tags,
            }
        )
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to create post.")
    return _hydrate_post(client, response.data[0], author_id)


def delete_post(post_id: str, user_id: str) -> None:
    client = get_supabase_admin()
    existing = (
        client.table("feed_posts").select("author_id,media_paths").eq("id", post_id).limit(1).execute()
    )
    if not existing.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found.")
    if existing.data[0]["author_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your post.")
    paths = existing.data[0].get("media_paths") or []
    if paths:
        try:
            client.storage.from_("feed").remove(paths)
        except Exception:
            pass
    client.table("feed_posts").delete().eq("id", post_id).execute()


def toggle_reaction(post_id: str, user_id: str, kind: str) -> dict:
    if kind not in {"like", "love", "insight", "curious"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid reaction.")
    client = get_supabase_admin()
    existing = (
        client.table("feed_reactions")
        .select("kind")
        .eq("post_id", post_id)
        .eq("user_id", user_id)
        .eq("kind", kind)
        .limit(1)
        .execute()
    )
    if existing.data:
        client.table("feed_reactions").delete().eq("post_id", post_id).eq("user_id", user_id).eq(
            "kind", kind
        ).execute()
        active = False
    else:
        client.table("feed_reactions").insert(
            {"post_id": post_id, "user_id": user_id, "kind": kind}
        ).execute()
        active = True
    return {"kind": kind, "active": active}


def list_comments(post_id: str) -> list[dict]:
    client = get_supabase_admin()
    response = (
        client.table("feed_comments")
        .select("id,post_id,user_id,body,created_at")
        .eq("post_id", post_id)
        .order("created_at", desc=False)
        .execute()
    )
    rows = response.data or []
    profiles = _profiles_for(client, [r["user_id"] for r in rows])
    for r in rows:
        r["author"] = profiles.get(r["user_id"], {"id": r["user_id"], "full_name": "Unknown"})
    return rows


def add_comment(post_id: str, user_id: str, body: str) -> dict:
    client = get_supabase_admin()
    body = body.strip()
    if not body:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Comment body required.")
    response = (
        client.table("feed_comments")
        .insert({"post_id": post_id, "user_id": user_id, "body": body})
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to add comment.")
    row = response.data[0]
    row["author"] = _profile_for(client, user_id)
    return row


def delete_comment(comment_id: int, user_id: str) -> None:
    client = get_supabase_admin()
    existing = (
        client.table("feed_comments").select("user_id").eq("id", comment_id).limit(1).execute()
    )
    if not existing.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found.")
    if existing.data[0]["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your comment.")
    client.table("feed_comments").delete().eq("id", comment_id).execute()
