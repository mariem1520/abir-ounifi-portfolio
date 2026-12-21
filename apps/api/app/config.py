from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Abir Portfolio AI Assistant API"
    app_version: str = "0.1.0"
    ai_provider: str = "local_verified"  # Future: openai | gemini | anthropic | ollama
    tts_provider: str = "none"           # Future: elevenlabs | openai | piper
    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
    ]
    knowledge_path: Path = Path(__file__).resolve().parent.parent / "knowledge" / "verified_portfolio.json"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
