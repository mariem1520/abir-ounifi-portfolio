import json
import logging
from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.config import settings
from app.core.rate_limit import enforce_rate_limit
from app.providers.base import ChatMessage, StreamEvent
from app.providers.local_verified import LocalVerifiedProvider
from app.providers.registry import get_llm_provider

logger = logging.getLogger("abir.chat.route")
router = APIRouter(prefix="/api", tags=["assistant"])


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1200)
    history: list[ChatMessage] = Field(default_factory=list, max_length=30)


def load_verified_knowledge() -> dict:
    if not settings.knowledge_path.exists():
        return {"verified_facts": {}, "placeholder_sections": []}
    return json.loads(settings.knowledge_path.read_text(encoding="utf-8"))


@router.post("/chat")
async def chat_stream(payload: ChatRequest, request: Request):
    enforce_rate_limit(request, bucket="chat")
    cleaned_msg = payload.message.strip()
    provider, used_fallback = get_llm_provider()
    knowledge = load_verified_knowledge()

    async def event_generator():
        if not cleaned_msg:
            err = StreamEvent(
                type="error",
                content="Please enter or speak a question first.",
                provider=provider.provider_id,
            )
            yield f"data: {err.model_dump_json()}\n\n"
            return

        meta = StreamEvent(
            type="meta",
            provider=provider.provider_id,
            fallback=used_fallback,
        )
        yield f"data: {meta.model_dump_json()}\n\n"

        try:
            async for event in provider.stream_reply(cleaned_msg, payload.history, knowledge):
                yield f"data: {event.model_dump_json()}\n\n"
        except Exception as exc:
            logger.warning("Chat stream failed on provider '%s': %s", provider.provider_id, exc.__class__.__name__)
            if provider.provider_id != "local_verified":
                local_fb = LocalVerifiedProvider()
                fb_meta = StreamEvent(type="meta", provider=local_fb.provider_id, fallback=True)
                yield f"data: {fb_meta.model_dump_json()}\n\n"
                async for event in local_fb.stream_reply(cleaned_msg, payload.history, knowledge):
                    yield f"data: {event.model_dump_json()}\n\n"
            else:
                err = StreamEvent(
                    type="error",
                    content="The assistant encountered an unexpected backend error. Please try again.",
                    provider=provider.provider_id,
                )
                yield f"data: {err.model_dump_json()}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
            "X-AI-Provider": provider.provider_id,
        },
    )
