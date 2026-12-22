import base64
import logging
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.core.rate_limit import enforce_rate_limit
from app.tts.registry import synthesize_with_fallback

logger = logging.getLogger("abir.tts.route")
router = APIRouter(prefix="/api", tags=["voice"])


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1200)
    voice: str | None = Field(default=None, max_length=80)


@router.post("/tts")
async def synthesize_speech(payload: TTSRequest, request: Request):
    """Preserved raw audio binary endpoint for backward compatibility."""
    enforce_rate_limit(request, bucket="tts")
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text must not be empty.")

    try:
        result, cache_hit = await synthesize_with_fallback(cleaned, payload.voice)
    except Exception as exc:
        logger.warning("TTS binary synthesis unavailable: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=503,
            detail="Female voice synthesis service is temporarily unavailable.",
        ) from exc

    return Response(
        content=result.audio_bytes,
        media_type=result.media_type,
        headers={
            "Cache-Control": "no-store",
            "X-TTS-Provider": result.provider_id,
            "X-TTS-Voice": result.voice_name,
            "X-TTS-Timing-Mode": result.timing_mode,
            "X-TTS-Cache": "HIT" if cache_hit else "MISS",
        },
    )


@router.post("/tts-timed")
async def synthesize_timed_speech(payload: TTSRequest, request: Request):
    """
    Returns synthesized female voice audio (base64) alongside real millisecond viseme timing
    derived directly from TTS WordBoundary events (`timing_mode: "word-viseme"`), or
    honestly reports `timing_mode: "none"` with `visemes: []` when timing metadata is unavailable.
    """
    enforce_rate_limit(request, bucket="tts")
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text must not be empty.")

    try:
        result, cache_hit = await synthesize_with_fallback(cleaned, payload.voice)
    except Exception as exc:
        logger.warning("Timed TTS synthesis unavailable: %s", exc.__class__.__name__)
        raise HTTPException(
            status_code=503,
            detail="Female voice synthesis service is temporarily unavailable.",
        ) from exc

    return {
        "audio_base64": base64.b64encode(result.audio_bytes).decode("ascii"),
        "media_type": result.media_type,
        "provider": result.provider_id,
        "voice": result.voice_name,
        "timing_mode": result.timing_mode,
        "visemes": result.visemes,
        "cache": "hit" if cache_hit else "miss",
    }
