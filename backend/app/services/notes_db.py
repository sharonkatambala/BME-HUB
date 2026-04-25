from typing import Any
from fastapi import HTTPException, status

from app.services.db import iso_now
from app.services.supabase_client import get_supabase_admin


def _get_owner_profile(client, owner_id: str) -> dict[str, Any]:
    profile = (
        client.table("profiles")
        .select("id,full_name,avatar_label,avatar_url,university")
        .eq("id", owner_id)
        .limit(1)
        .execute()
    )
    return profile.data[0] if profile.data else {"id": owner_id, "full_name": "Unknown"}


def _hydrate(client, row: dict[str, Any], current_user_id: str | None) -> dict[str, Any]:
    note_id = row["id"]
    owner = _get_owner_profile(client, row["owner_id"])

    likes = client.table("note_likes").select("user_id", count="exact").eq("note_id", note_id).execute()
    like_count = likes.count or 0
    liked_by_me = False
    if current_user_id and likes.data:
        liked_by_me = any(r["user_id"] == current_user_id for r in likes.data)

    saved_by_me = False
    if current_user_id:
        saves = (
            client.table("note_saves")
            .select("user_id")
            .eq("note_id", note_id)
            .eq("user_id", current_user_id)
            .limit(1)
            .execute()
        )
        saved_by_me = bool(saves.data)

    comments_count = (
        client.table("note_comments")
        .select("id", count="exact")
        .eq("note_id", note_id)
        .execute()
    ).count or 0

    public_url = None
    try:
        public_url = client.storage.from_("notes").get_public_url(row["storage_path"])
    except Exception:
        pass

    return {
        **row,
        "owner": owner,
        "like_count": like_count,
        "liked_by_me": liked_by_me,
        "saved_by_me": saved_by_me,
        "comments_count": comments_count,
        "download_url": public_url,
    }


def list_notes(current_user_id: str | None, *, limit: int = 50, offset: int = 0) -> list[dict]:
    client = get_supabase_admin()
    response = (
        client.table("notes")
        .select(
            "id,owner_id,title,description,course,semester,tags,storage_path,file_type,size_bytes,download_count,ai_summary,created_at,updated_at"
        )
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return [_hydrate(client, row, current_user_id) for row in (response.data or [])]


def get_note(note_id: str, current_user_id: str | None) -> dict:
    client = get_supabase_admin()
    response = client.table("notes").select("*").eq("id", note_id).limit(1).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    return _hydrate(client, response.data[0], current_user_id)


def create_note(
    *,
    owner_id: str,
    title: str,
    description: str | None,
    course: str | None,
    semester: str | None,
    tags: list[str],
    storage_path: str,
    file_type: str | None,
    size_bytes: int,
) -> dict:
    client = get_supabase_admin()
    response = (
        client.table("notes")
        .insert(
            {
                "owner_id": owner_id,
                "title": title,
                "description": description,
                "course": course,
                "semester": semester,
                "tags": tags,
                "storage_path": storage_path,
                "file_type": file_type,
                "size_bytes": size_bytes,
            }
        )
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to save note.")
    return _hydrate(client, response.data[0], owner_id)


def delete_note(note_id: str, owner_id: str) -> None:
    client = get_supabase_admin()
    # Verify ownership
    existing = client.table("notes").select("owner_id,storage_path").eq("id", note_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    row = existing.data[0]
    if row["owner_id"] != owner_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your note.")

    # Best-effort: remove the file from storage (ignore failures)
    try:
        client.storage.from_("notes").remove([row["storage_path"]])
    except Exception:
        pass

    client.table("notes").delete().eq("id", note_id).execute()


def toggle_like(note_id: str, user_id: str) -> tuple[bool, int]:
    client = get_supabase_admin()
    existing = (
        client.table("note_likes")
        .select("user_id")
        .eq("note_id", note_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if existing.data:
        client.table("note_likes").delete().eq("note_id", note_id).eq("user_id", user_id).execute()
        liked = False
    else:
        client.table("note_likes").insert({"note_id": note_id, "user_id": user_id}).execute()
        liked = True

    count_resp = (
        client.table("note_likes").select("user_id", count="exact").eq("note_id", note_id).execute()
    )
    return liked, count_resp.count or 0


def toggle_save(note_id: str, user_id: str) -> bool:
    client = get_supabase_admin()
    existing = (
        client.table("note_saves")
        .select("user_id")
        .eq("note_id", note_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    if existing.data:
        client.table("note_saves").delete().eq("note_id", note_id).eq("user_id", user_id).execute()
        return False
    client.table("note_saves").insert({"note_id": note_id, "user_id": user_id}).execute()
    return True


def list_saved_notes(user_id: str) -> list[dict]:
    client = get_supabase_admin()
    saves = client.table("note_saves").select("note_id").eq("user_id", user_id).execute()
    note_ids = [r["note_id"] for r in (saves.data or [])]
    if not note_ids:
        return []
    response = client.table("notes").select("*").in_("id", note_ids).execute()
    return [_hydrate(client, row, user_id) for row in (response.data or [])]


def list_comments(note_id: str) -> list[dict]:
    client = get_supabase_admin()
    response = (
        client.table("note_comments")
        .select("id,note_id,user_id,body,created_at")
        .eq("note_id", note_id)
        .order("created_at", desc=False)
        .execute()
    )
    rows = response.data or []
    if not rows:
        return []
    user_ids = list({r["user_id"] for r in rows})
    profiles_resp = (
        client.table("profiles")
        .select("id,full_name,avatar_label,avatar_url,university")
        .in_("id", user_ids)
        .execute()
    )
    profiles = {p["id"]: p for p in (profiles_resp.data or [])}
    for r in rows:
        r["author"] = profiles.get(
            r["user_id"], {"id": r["user_id"], "full_name": "Unknown"}
        )
    return rows


def add_comment(note_id: str, user_id: str, body: str) -> dict:
    client = get_supabase_admin()
    body = body.strip()
    if not body:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Comment body required.")
    response = (
        client.table("note_comments")
        .insert({"note_id": note_id, "user_id": user_id, "body": body})
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to add comment.")
    row = response.data[0]
    profile = _get_owner_profile(client, user_id)
    row["author"] = profile
    return row


def delete_comment(comment_id: int, user_id: str) -> None:
    client = get_supabase_admin()
    response = (
        client.table("note_comments")
        .select("user_id")
        .eq("id", comment_id)
        .limit(1)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found.")
    if response.data[0]["user_id"] != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your comment.")
    client.table("note_comments").delete().eq("id", comment_id).execute()


def increment_download(note_id: str) -> int:
    client = get_supabase_admin()
    current = client.table("notes").select("download_count").eq("id", note_id).limit(1).execute()
    if not current.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    new_count = (current.data[0]["download_count"] or 0) + 1
    client.table("notes").update({"download_count": new_count, "updated_at": iso_now()}).eq(
        "id", note_id
    ).execute()
    return new_count


def set_summary(note_id: str, owner_id: str, summary: str) -> dict:
    client = get_supabase_admin()
    existing = client.table("notes").select("owner_id").eq("id", note_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found.")
    if existing.data[0]["owner_id"] != owner_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your note.")
    response = (
        client.table("notes")
        .update({"ai_summary": summary, "updated_at": iso_now()})
        .eq("id", note_id)
        .execute()
    )
    return _hydrate(client, response.data[0], owner_id)
