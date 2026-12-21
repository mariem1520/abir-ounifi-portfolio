from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes.chat import router as chat_router
from app.routes.health import router as health_router
from app.routes.tts import router as tts_router

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Modular, provider-independent AI Assistant & Female Voice TTS API for Abir's Biomedical Engineering Portfolio.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-AI-Provider", "X-TTS-Provider", "X-TTS-Voice"],
)

app.include_router(health_router)
app.include_router(chat_router)
app.include_router(tts_router)
