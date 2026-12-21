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
    """Backward-compatible raw audio bytes endpoint."""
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
            "X-TTS-Timing": result.timing_source,
            "Access-Control-Expose-Headers": "X-TTS-Provider, X-TTS-Voice, X-TTS-Timing",
        },
    )


@router.post("/tts/rich")
async def synthesize_speech_with_visemes(payload: TTSRequest):
    """
    Returns synthesized female voice audio (base64) alongside real word-boundary
    derived viseme keyframes when supported (`edge_word_boundary`), or an empty
    viseme list with `timing_source: 'audio_fft_only'` for pure spectral FFT fallback.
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
        "timing_source": result.timing_source,
        "visemes": result.visemes,
    }
