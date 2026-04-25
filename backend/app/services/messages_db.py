from fastapi import HTTPException, status

from app.services.db import iso_now
from app.services.supabase_client import get_supabase_admin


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


def _is_member(client, thread_id: str, user_id: str) -> bool:
    resp = (
        client.table("thread_members")
        .select("user_id")
        .eq("thread_id", thread_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )
    return bool(resp.data)


def list_threads(user_id: str) -> list[dict]:
    client = get_supabase_admin()
    membership = client.table("thread_members").select("thread_id,last_read_at").eq("user_id", user_id).execute()
    member_rows = membership.data or []
    if not member_rows:
        return []
    thread_ids = [m["thread_id"] for m in member_rows]
    last_read = {m["thread_id"]: m.get("last_read_at") for m in member_rows}

    threads_resp = (
        client.table("threads")
        .select("*")
        .in_("id", thread_ids)
        .order("updated_at", desc=True)
        .execute()
    )
    threads = threads_resp.data or []

    # All members across these threads
    all_members_resp = (
        client.table("thread_members")
        .select("thread_id,user_id,last_read_at")
        .in_("thread_id", thread_ids)
        .execute()
    )
    members_by_thread: dict[str, list[dict]] = {}
    for m in all_members_resp.data or []:
        members_by_thread.setdefault(m["thread_id"], []).append(m)

    profiles = _profiles_for(
        client, [m["user_id"] for rows in members_by_thread.values() for m in rows]
    )

    # Last message per thread (small N, simple loop)
    out: list[dict] = []
    for t in threads:
        last_msg_resp = (
            client.table("direct_messages")
            .select("id,sender_id,body,created_at")
            .eq("thread_id", t["id"])
            .order("created_at", desc=True)
            .limit(1)
            .execute()
        )
        last_msg = (last_msg_resp.data or [None])[0]

        unread = 0
        if last_msg and last_read.get(t["id"]):
            unread_resp = (
                client.table("direct_messages")
                .select("id", count="exact")
                .eq("thread_id", t["id"])
                .gt("created_at", last_read[t["id"]])
                .neq("sender_id", user_id)
                .execute()
            )
            unread = unread_resp.count or 0
        elif last_msg and last_msg["sender_id"] != user_id:
            # No last_read_at recorded → treat all messages by others as unread
            unread_resp = (
                client.table("direct_messages")
                .select("id", count="exact")
                .eq("thread_id", t["id"])
                .neq("sender_id", user_id)
                .execute()
            )
            unread = unread_resp.count or 0

        thread_members = [
            {**m, "profile": profiles.get(m["user_id"], {"id": m["user_id"], "full_name": "Unknown"})}
            for m in members_by_thread.get(t["id"], [])
        ]

        out.append(
            {
                **t,
                "members": thread_members,
                "last_message": last_msg,
                "unread_count": unread,
            }
        )
    return out


def get_thread(thread_id: str, user_id: str) -> dict:
    client = get_supabase_admin()
    if not _is_member(client, thread_id, user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a member of this thread.")
    resp = client.table("threads").select("*").eq("id", thread_id).limit(1).execute()
    if not resp.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found.")
    members_resp = (
        client.table("thread_members")
        .select("thread_id,user_id,last_read_at,joined_at")
        .eq("thread_id", thread_id)
        .execute()
    )
    members = members_resp.data or []
    profiles = _profiles_for(client, [m["user_id"] for m in members])
    return {
        **resp.data[0],
        "members": [
            {**m, "profile": profiles.get(m["user_id"], {"id": m["user_id"], "full_name": "Unknown"})}
            for m in members
        ],
    }


def list_messages(thread_id: str, user_id: str, *, limit: int = 200) -> list[dict]:
    client = get_supabase_admin()
    if not _is_member(client, thread_id, user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a member of this thread.")
    resp = (
        client.table("direct_messages")
        .select("id,thread_id,sender_id,body,created_at")
        .eq("thread_id", thread_id)
        .order("created_at", desc=False)
        .limit(limit)
        .execute()
    )
    return resp.data or []


def send_message(thread_id: str, user_id: str, body: str) -> dict:
    client = get_supabase_admin()
    if not _is_member(client, thread_id, user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a member of this thread.")
    body = body.strip()
    if not body:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message body required.")
    resp = (
        client.table("direct_messages")
        .insert({"thread_id": thread_id, "sender_id": user_id, "body": body})
        .execute()
    )
    if not resp.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to send message.")
    # Touch thread.updated_at so it sorts to the top
    client.table("threads").update({"updated_at": iso_now()}).eq("id", thread_id).execute()
    return resp.data[0]


def mark_read(thread_id: str, user_id: str) -> None:
    client = get_supabase_admin()
    if not _is_member(client, thread_id, user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a member of this thread.")
    client.table("thread_members").update({"last_read_at": iso_now()}).eq("thread_id", thread_id).eq(
        "user_id", user_id
    ).execute()


def open_dm(current_user_id: str, peer_id: str) -> dict:
    """Find or create a 1:1 DM thread between two users."""
    if current_user_id == peer_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot DM yourself.")
    client = get_supabase_admin()

    # Find existing DM where both users are members
    my_threads = (
        client.table("thread_members").select("thread_id").eq("user_id", current_user_id).execute()
    )
    my_ids = [r["thread_id"] for r in (my_threads.data or [])]
    if my_ids:
        peer_in_mine = (
            client.table("thread_members")
            .select("thread_id")
            .eq("user_id", peer_id)
            .in_("thread_id", my_ids)
            .execute()
        )
        candidate_ids = [r["thread_id"] for r in (peer_in_mine.data or [])]
        if candidate_ids:
            dm_threads = (
                client.table("threads")
                .select("*")
                .in_("id", candidate_ids)
                .eq("kind", "dm")
                .limit(1)
                .execute()
            )
            if dm_threads.data:
                return dm_threads.data[0]

    # Otherwise create a new thread + memberships
    new_thread = (
        client.table("threads")
        .insert({"kind": "dm", "title": None, "created_by": current_user_id})
        .execute()
    )
    if not new_thread.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to create thread.")
    thread_id = new_thread.data[0]["id"]
    client.table("thread_members").insert(
        [
            {"thread_id": thread_id, "user_id": current_user_id},
            {"thread_id": thread_id, "user_id": peer_id},
        ]
    ).execute()
    return new_thread.data[0]


def create_group(current_user_id: str, *, title: str, member_ids: list[str]) -> dict:
    client = get_supabase_admin()
    title = (title or "").strip()
    if not title:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Group title required.")
    member_ids = list({mid for mid in member_ids if mid and mid != current_user_id})
    new_thread = (
        client.table("threads")
        .insert({"kind": "group", "title": title, "created_by": current_user_id})
        .execute()
    )
    if not new_thread.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to create group.")
    thread_id = new_thread.data[0]["id"]
    rows = [{"thread_id": thread_id, "user_id": current_user_id}]
    rows.extend({"thread_id": thread_id, "user_id": m} for m in member_ids)
    client.table("thread_members").insert(rows).execute()
    return new_thread.data[0]


def search_users(query: str, current_user_id: str, *, limit: int = 10) -> list[dict]:
    """Find users by name or university (excludes the current user)."""
    client = get_supabase_admin()
    q = query.strip()
    if not q:
        return []
    # Supabase Python SDK supports OR via .or_() with PostgREST syntax
    response = (
        client.table("profiles")
        .select("id,full_name,avatar_label,avatar_url,university")
        .or_(f"full_name.ilike.%{q}%,university.ilike.%{q}%")
        .neq("id", current_user_id)
        .limit(limit)
        .execute()
    )
    return response.data or []
