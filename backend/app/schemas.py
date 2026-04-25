from typing import Literal

from pydantic import BaseModel, Field


class ProfileResponse(BaseModel):
    id: str
    email: str | None = None
    full_name: str
    role_label: str
    avatar_label: str
    university: str | None = None
    bio: str | None = None
    year_of_study: str | None = None
    specialization: str | None = None
    avatar_url: str | None = None


class AuthMeResponse(BaseModel):
    profile: ProfileResponse


class ChatSummary(BaseModel):
    id: str
    title: str
    mode: Literal["general", "report", "device", "troubleshoot"]
    preview: str | None = None
    starred: bool = False
    created_at: str | None = None
    updated_at: str | None = None


class ChatMessage(BaseModel):
    id: str | None = None
    role: Literal["user", "assistant"]
    content: str
    created_at: str | None = None


class ChatDetailResponse(BaseModel):
    chat: ChatSummary
    messages: list[ChatMessage]


class ChatRequest(BaseModel):
    chat_id: str | None = None
    message: str = Field(min_length=1, max_length=6000)
    mode: Literal["general", "report", "device", "troubleshoot"] = "general"


class ChatResponse(BaseModel):
    chat: ChatSummary
    assistant_message: ChatMessage


class InlineChatRequest(BaseModel):
    """One-shot chat for the slide-over AI panel — never persisted to recents."""

    history: list[ChatMessage] = Field(default_factory=list, max_length=20)
    message: str = Field(min_length=1, max_length=6000)


class InlineChatResponse(BaseModel):
    content: str


class UpdateChatRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class DeleteChatResponse(BaseModel):
    success: bool = True


class HealthResponse(BaseModel):
    status: str
    supabase_configured: bool
    groq_configured: bool
