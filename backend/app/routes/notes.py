from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.services.ai import generate_quiz, summarize_text
from app.services.auth import AuthenticatedUser, get_current_user
from app.services import notes_db


router = APIRouter(prefix="/api/notes", tags=["notes"])


class CreateNoteRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    course: str | None = Field(default=None, max_length=120)
    semester: str | None = Field(default=None, max_length=40)
    tags: list[str] = Field(default_factory=list)
    storage_path: str = Field(min_length=1, max_length=500)
    file_type: str | None = Field(default=None, max_length=80)
    size_bytes: int = Field(default=0, ge=0)


class CommentRequest(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class SummarizeRequest(BaseModel):
    source_text: str | None = Field(default=None, max_length=12000)


class QuizRequest(BaseModel):
    source_text: str | None = Field(default=None, max_length=12000)
    n_questions: int = Field(default=5, ge=3, le=10)


@router.get("")
async def list_notes(current_user: AuthenticatedUser = Depends(get_current_user)) -> list[dict]:
    return notes_db.list_notes(current_user.id)


@router.get("/saved")
async def list_saved(current_user: AuthenticatedUser = Depends(get_current_user)) -> list[dict]:
    return notes_db.list_saved_notes(current_user.id)


@router.get("/{note_id}")
async def get_note(note_id: str, current_user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    return notes_db.get_note(note_id, current_user.id)


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_note(
    request: CreateNoteRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    # Storage path must be scoped to the current user (matches RLS folder policy)
    if not request.storage_path.startswith(f"{current_user.id}/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Storage path must be scoped to your user folder.",
        )
    return notes_db.create_note(
        owner_id=current_user.id,
        title=request.title.strip(),
        description=(request.description or "").strip() or None,
        course=(request.course or "").strip() or None,
        semester=(request.semester or "").strip() or None,
        tags=[t.strip() for t in request.tags if t.strip()],
        storage_path=request.storage_path,
        file_type=request.file_type,
        size_bytes=request.size_bytes,
    )


@router.delete("/{note_id}")
async def delete_note(note_id: str, current_user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    notes_db.delete_note(note_id, current_user.id)
    return {"success": True}


@router.post("/{note_id}/like")
async def toggle_like(note_id: str, current_user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    liked, count = notes_db.toggle_like(note_id, current_user.id)
    return {"liked": liked, "like_count": count}


@router.post("/{note_id}/save")
async def toggle_save(note_id: str, current_user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    saved = notes_db.toggle_save(note_id, current_user.id)
    return {"saved": saved}


@router.post("/{note_id}/download")
async def increment_download(note_id: str, _: AuthenticatedUser = Depends(get_current_user)) -> dict:
    new_count = notes_db.increment_download(note_id)
    return {"download_count": new_count}


@router.get("/{note_id}/comments")
async def list_comments(note_id: str, _: AuthenticatedUser = Depends(get_current_user)) -> list[dict]:
    return notes_db.list_comments(note_id)


@router.post("/{note_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(
    note_id: str,
    request: CommentRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    return notes_db.add_comment(note_id, current_user.id, request.body)


@router.delete("/comments/{comment_id}")
async def delete_comment(
    comment_id: int,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    notes_db.delete_comment(comment_id, current_user.id)
    return {"success": True}


@router.post("/{note_id}/summarize")
async def summarize_note(
    note_id: str,
    request: SummarizeRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    """Generate (or regenerate) an AI summary for the note.

    Frontend supplies `source_text` (e.g. extracted PDF text or the description) — we keep
    extraction client-side so the backend doesn't need PDF parsers in this phase.
    Falls back to the note's title + description if no source text is provided.
    """
    note = notes_db.get_note(note_id, current_user.id)
    if note["owner_id"] != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the owner can generate a summary.")

    text = (request.source_text or "").strip()
    if not text:
        text = "\n\n".join(filter(None, [note.get("title"), note.get("description")]))
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No source text available to summarize. Add a description or paste extracted text.",
        )

    summary = await summarize_text(text)
    return notes_db.set_summary(note_id, current_user.id, summary)


@router.post("/{note_id}/quiz")
async def quiz_note(
    note_id: str,
    request: QuizRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
) -> dict:
    """Generate a multiple-choice quiz from the note for self-study.

    Available to any authenticated user (not just the owner) — quizzes are
    a learning aid, not edits to the note.
    """
    note = notes_db.get_note(note_id, current_user.id)

    text = (request.source_text or "").strip()
    if not text:
        text = "\n\n".join(filter(None, [note.get("title"), note.get("description"), note.get("ai_summary")]))
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No source text available to quiz on. Add a description or generate an AI summary first.",
        )

    questions = await generate_quiz(text, n_questions=request.n_questions)
    return {"note_id": note_id, "questions": questions}
