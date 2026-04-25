from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.schemas import AuthMeResponse, ProfileResponse
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.db import ensure_profile, iso_now
from app.services.supabase_client import get_supabase_admin

router = APIRouter(prefix="/api/auth", tags=["auth"])


class UpdateProfileRequest(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    university: str | None = Field(default=None, max_length=200)
    bio: str | None = Field(default=None, max_length=600)
    year_of_study: str | None = Field(default=None, max_length=40)
    specialization: str | None = Field(default=None, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=500)


@router.get("/me", response_model=AuthMeResponse)
async def get_me(current_user: AuthenticatedUser = Depends(get_current_user)) -> AuthMeResponse:
    profile = ensure_profile(current_user)
    return AuthMeResponse(profile=ProfileResponse(**profile))


@router.put("/me", response_model=AuthMeResponse)
async def update_me(
    request: UpdateProfileRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> AuthMeResponse:
    client = get_supabase_admin()
    payload: dict = {"updated_at": iso_now()}
    for field in (
        "full_name",
        "university",
        "bio",
        "year_of_study",
        "specialization",
        "avatar_url",
    ):
        value = getattr(request, field)
        if value is None:
            continue
        cleaned = value.strip() if isinstance(value, str) else value
        if field == "full_name" and not cleaned:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Full name cannot be empty.",
            )
        payload[field] = cleaned or None

    if request.full_name and request.full_name.strip():
        # Refresh avatar_label to match new name initials
        parts = [p for p in request.full_name.strip().split() if p]
        payload["avatar_label"] = (
            "".join(p[0].upper() for p in parts[:2]) if parts else "BC"
        )

    response = client.table("profiles").update(payload).eq("id", current_user.id).execute()
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
    return AuthMeResponse(profile=ProfileResponse(**response.data[0]))
