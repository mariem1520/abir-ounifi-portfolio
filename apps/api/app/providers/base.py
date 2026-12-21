from abc import ABC, abstractmethod
from collections.abc import AsyncIterator
from pydantic import BaseModel, Field


class UIActionHint(BaseModel):
    type: str = Field(..., description="Frontend UI action identifier, e.g. 'navigate' or 'open_drawer'")
    target: str = Field(..., description="Target section or resource ID")
    label: str = Field(..., description="Button label shown inline in chat")


class StreamEvent(BaseModel):
    type: str  # "token" | "action" | "done" | "error"
    content: str = ""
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


class TTSProvider(ABC):
    """Provider-independent interface for future neural TTS + phoneme/viseme timing."""

    provider_id: str

    @abstractmethod
    async def synthesize(self, text: str) -> dict:
        raise NotImplementedError
