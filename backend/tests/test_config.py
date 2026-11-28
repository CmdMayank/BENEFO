from app.core.config import Settings, get_settings


def test_settings_defaults():
    settings = get_settings()
    assert settings.PROJECT_NAME == "BENEFO API"
    assert settings.API_V1_STR == "/api/v1"
    assert "core" in settings.ENABLED_FEATURES
    assert "http://localhost:5173" in settings.CORS_ORIGINS


def test_custom_settings():
    s = Settings(
        PROJECT_NAME="Custom BENEFO",
        ENVIRONMENT="production",
        DEBUG=True,
    )
    assert s.PROJECT_NAME == "Custom BENEFO"
    assert s.ENVIRONMENT == "production"
    assert s.DEBUG is True
