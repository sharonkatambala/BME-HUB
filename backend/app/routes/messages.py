from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.services.auth import AuthenticatedUser, get_current_user
from app.services import messages_db


router = APIRouter(prefix="/api/messages", tags=["messages"])


class SendMessageRequest(BaseModel):
    body: str = Field(min_length=1, max_length=4000)


class OpenDMRequest(BaseModel):
    peer_id: str


class CreateGroupRequest(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    member_ids: list[str] = Field(default_factory=list, max_length=50)


@router.get("/threads")
async def list_threads(current_user: AuthenticatedUser = Depends(get_current_user)) -> list[dict]:
    return messages_db.list_threads(current_user.id)


@router.get("/threads/{thread_id}")
async def get_thread(
    thread_id: str, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    return messages_db.get_thread(thread_id, current_user.id)


@router.get("/threads/{thread_id}/messages")
async def list_messages(
    thread_id: str, current_user: AuthenticatedUser = Depends(get_current_user)
) -> list[dict]:
    return messages_db.list_messages(thread_id, current_user.id)


@router.post("/threads/{thread_id}/messages", status_code=status.HTTP_201_CREATED)
async def send_message(
    thread_id: str,
    request: SendMessageRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return messages_db.send_message(thread_id, current_user.id, request.body)


@router.post("/threads/{thread_id}/read")
async def mark_read(
    thread_id: str, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    messages_db.mark_read(thread_id, current_user.id)
    return {"success": True}


@router.post("/dm", status_code=status.HTTP_201_CREATED)
async def open_dm(
    request: OpenDMRequest, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    return messages_db.open_dm(current_user.id, request.peer_id)


@router.post("/groups", status_code=status.HTTP_201_CREATED)
async def create_group(
    request: CreateGroupRequest, current_user: AuthenticatedUser = Depends(get_current_user)
) -> dict:
    return messages_db.create_group(
        current_user.id, title=request.title, member_ids=request.member_ids
    )


@router.get("/users/search")
async def search_users(
    q: str, current_user: AuthenticatedUser = Depends(get_current_user)
) -> list[dict]:
    return messages_db.search_users(q, current_user.id)
