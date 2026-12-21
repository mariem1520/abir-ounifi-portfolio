from fastapi import APIRouter
from app.config import settings

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "ai_provider": settings.ai_provider,
        "tts_provider": settings.tts_provider,
        "knowledge_loaded": settings.knowledge_path.exists(),
    }
