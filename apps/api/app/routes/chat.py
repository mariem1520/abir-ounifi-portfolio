import json
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.config import settings
from app.providers.base import ChatMessage
from app.providers.registry import get_llm_provider

router = APIRouter(prefix="/api", tags=["assistant"])


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1200)
    history: list[ChatMessage] = Field(default_factory=list)


def load_verified_knowledge() -> dict:
    if not settings.knowledge_path.exists():
        return {"verified_facts": {}, "placeholder_sections": []}
    return json.loads(settings.knowledge_path.read_text(encoding="utf-8"))


@router.post("/chat")
async def chat_stream(payload: ChatRequest):
    provider = get_llm_provider()
    knowledge = load_verified_knowledge()

    async def event_generator():
        async for event in provider.stream_reply(payload.message, payload.history, knowledge):
            yield f"data: {event.model_dump_json()}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-AI-Provider": provider.provider_id,
        },
    )
