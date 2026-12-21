import sys
from app.config import settings
from app.providers.base import TTSProvider, TTSResult
from app.tts.providers import (
    DisabledTTSProvider,
    EdgeNeuralTTSProvider,
    OpenAITTSProvider,
    WindowsSapiTTSProvider,
)


def get_primary_tts_provider() -> TTSProvider:
    name = settings.tts_provider.lower().strip()
    if name == "none":
        return DisabledTTSProvider()
    if name == "openai_tts" and settings.openai_api_key:
        return OpenAITTSProvider(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            model=settings.openai_tts_model,
            default_voice=settings.openai_tts_voice,
        )
    if name == "windows_sapi":
        return WindowsSapiTTSProvider()
    return EdgeNeuralTTSProvider(default_voice=settings.tts_voice)


async def synthesize_with_fallback(text: str, voice: str | None = None) -> TTSResult:
    """
    Runs the configured female voice TTS provider, falling back seamlessly to offline
    local Windows SAPI female WAV synthesis if network neural TTS is unreachable.
    """
    primary = get_primary_tts_provider()
    if primary.provider_id == "none":
        return await primary.synthesize(text, voice)

    try:
        return await primary.synthesize(text, voice)
    except Exception:
        if primary.provider_id != "windows_sapi" and sys.platform == "win32":
            fallback = WindowsSapiTTSProvider()
            return await fallback.synthesize(text, voice)
        raise
