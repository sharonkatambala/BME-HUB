from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.services.auth import AuthenticatedUser, get_current_user
from app.services import feed_db


router = APIRouter(prefix="/api/feed", tags=["feed"])


class CreatePostRequest(BaseModel):
    kind: str = Field(default="text", pattern="^(text|image|link|question)$")
    body: str = Field(min_length=1, max_length=4000)
    media_paths: list[str] = Field(default_factory=list, max_length=4)
    link_url: str | None = Field(default=None, max_length=600)
    tags: list[str] = Field(default_factory=list, max_length=8)


class CommentRequest(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class ReactionRequest(BaseModel):
    kind: str = Field(pattern="^(like|love|insight|curious)$")


@router.get("")
async def list_posts(
    kind: str | None = None,
    tag: str | None = None,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> list[dict]:
    return feed_db.list_posts(current_user.id, kind=kind, tag=tag)


@router.get("/topic-counts")
async def topic_counts(
    tags: str,
    _: AuthenticatedUser = Depends(get_current_user),
) -> dict[str, int]:
    """Return post counts for a comma-separated list of tags."""
    tag_list = [t.strip() for t in tags.split(",") if t.strip()]
    return feed_db.topic_counts(tag_list)


@router.get("/{post_id}")
async def get_post(post_id: str, current_user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    return feed_db.get_post(post_id, current_user.id)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_post(
    request: CreatePostRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    # Media paths must be scoped to the user's folder
    for p in request.media_paths:
        if not p.startswith(f"{current_user.id}/"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Media paths must be scoped to your user folder.",
            )
    return feed_db.create_post(
        author_id=current_user.id,
        kind=request.kind,
        body=request.body.strip(),
        media_paths=request.media_paths,
        link_url=(request.link_url or "").strip() or None,
        tags=[t.strip().lstrip("#") for t in request.tags if t.strip()],
    )


@router.delete("/{post_id}")
async def delete_post(
    post_id: str, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    feed_db.delete_post(post_id, current_user.id)
    return {"success": True}


@router.post("/{post_id}/react")
async def react(
    post_id: str,
    request: ReactionRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return feed_db.toggle_reaction(post_id, current_user.id, request.kind)


@router.get("/{post_id}/comments")
async def list_comments(
    post_id: str, _: AuthenticatedUser = Depends(get_current_user)
) -> list[dict]:
    return feed_db.list_comments(post_id)


@router.post("/{post_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(
    post_id: str,
    request: CommentRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return feed_db.add_comment(post_id, current_user.id, request.body)


@router.delete("/comments/{comment_id}")
async def delete_comment(
    comment_id: int, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    feed_db.delete_comment(comment_id, current_user.id)
    return {"success": True}
