import json
from pathlib import Path
from typing import Any
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Abir Ounifi Portfolio AI Assistant API"
    app_version: str = "1.0.0"
    app_env: str = "development"  # development | production

    # Modular AI backend: local_verified (verified knowledge engine, $0) | openai | gemini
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

    # Security, rate limiting, and deterministic TTS caching
    rate_limit_rpm: int = 40
    tts_cache_max_entries: int = 64

    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
    ]
    knowledge_path: Path = Path(__file__).resolve().parent.parent / "knowledge" / "verified_portfolio.json"

    @field_validator("allowed_origins", mode="before")
    @classmethod
    def parse_allowed_origins(cls, value: Any) -> list[str]:
        if isinstance(value, list):
            return [str(v).strip().rstrip("/") for v in value if str(v).strip()]
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(v).strip().rstrip("/") for v in parsed if str(v).strip()]
                except json.JSONDecodeError:
                    pass
            return [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
        return []

    @property
    def is_production(self) -> bool:
        return self.app_env.lower().strip() == "production"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
