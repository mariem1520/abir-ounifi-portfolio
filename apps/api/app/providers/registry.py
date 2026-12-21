from app.config import settings
from app.providers.base import LLMProvider
from app.providers.local_verified import LocalVerifiedProvider


def get_llm_provider() -> LLMProvider:
    """
    Factory resolving the configured AI provider.
    Milestone 1–2 default: `local_verified` (zero external dependencies or paid API keys).
    Future providers (OpenAI, Gemini, Anthropic, Ollama) plug into this registry cleanly.
    """
    provider_name = settings.ai_provider.lower().strip()
    if provider_name == "local_verified":
        return LocalVerifiedProvider()

    # Graceful fallback until external provider adapters are configured
    return LocalVerifiedProvider()
