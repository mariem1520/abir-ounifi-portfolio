import base64
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.tts.registry import synthesize_with_fallback

router = APIRouter(prefix="/api", tags=["voice"])


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1200)
    voice: str | None = Field(default=None, max_length=80)


@router.post("/tts")
async def synthesize_speech(payload: TTSRequest):
    """Preserved raw audio binary endpoint for backward compatibility."""
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text must not be empty.")

    try:
        result = await synthesize_with_fallback(cleaned, payload.voice)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Female voice TTS service unavailable: {exc}",
        ) from exc

    return Response(
        content=result.audio_bytes,
        media_type=result.media_type,
        headers={
            "Cache-Control": "no-store",
            "X-TTS-Provider": result.provider_id,
            "X-TTS-Voice": result.voice_name,
            "X-TTS-Timing-Mode": result.timing_mode,
            "Access-Control-Expose-Headers": "X-TTS-Provider, X-TTS-Voice, X-TTS-Timing-Mode",
        },
    )


@router.post("/tts-timed")
async def synthesize_timed_speech(payload: TTSRequest):
    """
    Returns synthesized female voice audio (base64) alongside real millisecond viseme timing
    derived directly from TTS WordBoundary events (`timing_mode: "word-viseme"`), or
    honestly reports `timing_mode: "none"` with `visemes: []` when the active provider
    does not emit timing metadata (triggering Web Audio spectral fallback on the client).
    """
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Text must not be empty.")

    try:
        result = await synthesize_with_fallback(cleaned, payload.voice)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Female voice TTS service unavailable: {exc}",
        ) from exc

    return {
        "audio_base64": base64.b64encode(result.audio_bytes).decode("ascii"),
        "media_type": result.media_type,
        "provider": result.provider_id,
        "voice": result.voice_name,
        "timing_mode": result.timing_mode,
        "visemes": result.visemes,
    }
