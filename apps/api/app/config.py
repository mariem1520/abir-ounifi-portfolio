from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Abir Portfolio AI Assistant API"
    app_version: str = "0.2.0"

    # Modular LLM provider: local_verified | openai | gemini
    ai_provider: str = "local_verified"
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    # Modular Female Voice TTS provider: edge_tts | windows_sapi | openai_tts | none
    tts_provider: str = "edge_tts"
    tts_voice: str = "en-US-AriaNeural"
    openai_tts_model: str = "tts-1"
    openai_tts_voice: str = "nova"

    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
    ]
    knowledge_path: Path = Path(__file__).resolve().parent.parent / "knowledge" / "verified_portfolio.json"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
