from collections import OrderedDict
import logging
import sys

from app.config import settings
from app.providers.base import TTSProvider, TTSResult
from app.tts.providers import (
    DisabledTTSProvider,
    EdgeNeuralTTSProvider,
    OpenAITTSProvider,
    WindowsSapiTTSProvider,
)

logger = logging.getLogger("abir.tts")

_TTS_CACHE: OrderedDict[tuple[str, str, str], TTSResult] = OrderedDict()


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


async def synthesize_with_fallback(text: str, voice: str | None = None) -> tuple[TTSResult, bool]:
    """
    Runs the configured female voice TTS provider with bounded in-memory LRU caching
    (eliminating repeat outbound synthesis for deterministic verified-knowledge answers)
    and preserves local Windows SAPI offline fallback on win32 hosts.
    Returns `(TTSResult, cache_hit)`.
    """
    primary = get_primary_tts_provider()
    if primary.provider_id == "none":
        return await primary.synthesize(text, voice), False

    resolved_voice = (voice or settings.tts_voice).strip()
    cache_key = (primary.provider_id, resolved_voice, " ".join(text.split()))

    if settings.tts_cache_max_entries > 0 and cache_key in _TTS_CACHE:
        _TTS_CACHE.move_to_end(cache_key)
        return _TTS_CACHE[cache_key], True

    try:
        result = await primary.synthesize(text, voice)
    except Exception as exc:
        logger.warning("Primary TTS provider '%s' failed: %s", primary.provider_id, exc.__class__.__name__)
        if primary.provider_id != "windows_sapi" and sys.platform == "win32":
            fallback = WindowsSapiTTSProvider()
            result = await fallback.synthesize(text, voice)
            return result, False
        raise

    if settings.tts_cache_max_entries > 0 and len(result.audio_bytes) >= 256:
        _TTS_CACHE[cache_key] = result
        _TTS_CACHE.move_to_end(cache_key)
        while len(_TTS_CACHE) > settings.tts_cache_max_entries:
            _TTS_CACHE.popitem(last=False)

    return result, False
