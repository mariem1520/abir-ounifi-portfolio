from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from pydantic import BaseModel, Field


class UIActionHint(BaseModel):
    type: str = Field(..., description="Frontend UI action identifier, e.g. 'navigate'")
    target: str = Field(..., description="Target section or resource ID")
    label: str = Field(..., description="Button label shown inline in chat")


class StreamEvent(BaseModel):
    type: str  # "meta" | "token" | "action" | "done" | "error"
    content: str = ""
    provider: str = ""
    fallback: bool = False
    action: UIActionHint | None = None


class ChatMessage(BaseModel):
    role: str
    content: str


class LLMProvider(ABC):
    """Provider-independent interface for streaming grounded AI responses."""

    provider_id: str

    @abstractmethod
    async def stream_reply(
        self,
        user_message: str,
        history: list[ChatMessage],
        knowledge: dict,
    ) -> AsyncIterator[StreamEvent]:
        raise NotImplementedError


@dataclass
class TTSResult:
    audio_bytes: bytes
    media_type: str
    provider_id: str
    voice_name: str
    timing_mode: str = "none"  # "word-viseme" | "none"
    visemes: list[dict] = field(default_factory=list)


class TTSProvider(ABC):
    """Provider-independent interface for female voice speech synthesis returning real audio bytes."""

    provider_id: str

    @abstractmethod
    async def synthesize(self, text: str, voice: str | None = None) -> TTSResult:
        raise NotImplementedError
