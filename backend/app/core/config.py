from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Typed application configuration loaded from environment variables and .env file.
    """
    PROJECT_NAME: str = "BENEFO API"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # CORS configuration
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # Supabase configuration
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""
    SUPABASE_DB_URL: str = ""
    SUPABASE_SSL_CERT: str = ""

    # Ingestion & Scheduling configuration
    INGESTION_INTERVAL_HOURS: int = 12
    RUN_IN_PROCESS_WORKER: bool = False

    # Document & OCR configuration
    SUPABASE_STORAGE_BUCKET: str = "citizen-documents"
    ENABLE_DOCUMENT_OCR: bool = True

    # LLM configuration (configurable provider with reliable fallback)
    LLM_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.6-flash"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    LLM_TIMEOUT_SECONDS: float = 25.0
    LLM_MAX_RETRIES: int = 1

    # Feature flags for enabled-dependency readiness
    ENABLED_FEATURES: List[str] = ["core", "ingestion", "voice"]

    @property
    def supabase_base_url(self) -> str:
        if not self.SUPABASE_URL:
            return ""
        from urllib.parse import urlparse
        p = urlparse(self.SUPABASE_URL)
        return f"{p.scheme}://{p.netloc}"

    @property
    def supabase_jwks_url(self) -> str:
        base = self.supabase_base_url
        return f"{base}/auth/v1/.well-known/jwks.json" if base else ""

    @property
    def supabase_jwt_issuer(self) -> str:
        base = self.supabase_base_url
        return f"{base}/auth/v1" if base else ""

    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


@lru_cache()
def get_settings() -> Settings:
    return Settings()
