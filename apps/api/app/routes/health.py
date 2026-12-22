from fastapi import APIRouter
from app.config import settings
from app.providers.registry import get_llm_provider
from app.tts.registry import get_primary_tts_provider

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health_check():
    llm_provider, llm_fallback = get_llm_provider()
    tts_provider = get_primary_tts_provider()
    is_verified_engine = llm_provider.provider_id == "local_verified"
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "ai_engine_type": "verified_knowledge_engine" if is_verified_engine else "external_llm",
        "ai_provider_configured": settings.ai_provider,
        "ai_provider_active": llm_provider.provider_id,
        "ai_provider_fallback": llm_fallback,
        "tts_provider_active": tts_provider.provider_id,
        "tts_voice": settings.tts_voice if tts_provider.provider_id == "edge_tts" else settings.openai_tts_voice,
        "external_keys_configured": {
            "openai": bool(settings.openai_api_key),
            "gemini": bool(settings.gemini_api_key),
        },
        "knowledge_loaded": settings.knowledge_path.exists(),
    }
