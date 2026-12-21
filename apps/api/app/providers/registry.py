from app.config import settings
from app.providers.base import LLMProvider
from app.providers.external_llm import GeminiProvider, OpenAICompatibleProvider
from app.providers.local_verified import LocalVerifiedProvider


def get_llm_provider() -> tuple[LLMProvider, bool]:
    """
    Factory resolving the configured AI provider adapter.
    Returns `(provider, used_fallback)`.
    - `local_verified`: default zero-key local grounded provider.
    - `openai`: uses backend `OPENAI_API_KEY` (or keyless local Ollama URL).
    - `gemini`: uses backend `GEMINI_API_KEY`.
    If an external provider is selected without credentials, gracefully falls back
    to `LocalVerifiedProvider` and marks `used_fallback=True`.
    """
    name = settings.ai_provider.lower().strip()

    if name == "openai":
        is_local_endpoint = "127.0.0.1" in settings.openai_base_url or "localhost" in settings.openai_base_url
        if settings.openai_api_key or is_local_endpoint:
            return (
                OpenAICompatibleProvider(
                    api_key=settings.openai_api_key,
                    base_url=settings.openai_base_url,
                    model=settings.openai_model,
                ),
                False,
            )
        return LocalVerifiedProvider(), True

    if name == "gemini":
        if settings.gemini_api_key:
            return GeminiProvider(api_key=settings.gemini_api_key, model=settings.gemini_model), False
        return LocalVerifiedProvider(), True

    return LocalVerifiedProvider(), False
