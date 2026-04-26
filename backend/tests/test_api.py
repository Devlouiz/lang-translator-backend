# API endpoint tests for SlashTranslate Flask server.
# Uses mocked translator to avoid loading the NLLB model during tests.

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
from unittest.mock import patch


@pytest.fixture
def client():
    """Create a Flask test client with the translator mocked."""
    mock_result = {
        "success": True,
        "translated_text": "Bonjour",
        "source_language": "en",
        "target_language": "fra_Latn",
        "model_used": "facebook/nllb-200-distilled-600M",
    }
    with patch("app.translate_text", return_value=mock_result):
        from app import app, limiter
        app.config["TESTING"] = True
        limiter.enabled = False  # Disable rate limiting during tests
        with app.test_client() as c:
            yield c
        limiter.enabled = True


class TestHealthEndpoint:
    def test_health_returns_ok(self, client):
        resp = client.get("/api/health")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["status"] == "ok"
        assert "model" in data
        assert data["version"] == "1.0.0"


class TestLanguagesEndpoint:
    def test_returns_language_list(self, client):
        resp = client.get("/api/languages")
        assert resp.status_code == 200
        data = resp.get_json()
        assert "languages" in data
        assert len(data["languages"]) == 20

    def test_each_language_has_required_fields(self, client):
        resp = client.get("/api/languages")
        for lang in resp.get_json()["languages"]:
            assert "code" in lang
            assert "name" in lang
            assert "native" in lang
            assert "aliases" in lang


class TestTranslateEndpoint:
    def test_valid_translation(self, client):
        resp = client.post("/api/translate", json={
            "text": "Hello",
            "target_language": "fr",
        })
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["translated_text"] == "Bonjour"

    def test_valid_full_language_name(self, client):
        resp = client.post("/api/translate", json={
            "text": "Hello",
            "target_language": "french",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_case_insensitive_language(self, client):
        resp = client.post("/api/translate", json={
            "text": "Hello",
            "target_language": "FR",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_empty_text_returns_400(self, client):
        resp = client.post("/api/translate", json={
            "text": "",
            "target_language": "fr",
        })
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["success"] is False
        assert data["code"] == "EMPTY_TEXT"

    def test_whitespace_only_text_returns_400(self, client):
        resp = client.post("/api/translate", json={
            "text": "   ",
            "target_language": "fr",
        })
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["code"] == "EMPTY_TEXT"

    def test_missing_text_field_returns_400(self, client):
        resp = client.post("/api/translate", json={
            "target_language": "fr",
        })
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["code"] == "EMPTY_TEXT"

    def test_invalid_language_returns_400(self, client):
        resp = client.post("/api/translate", json={
            "text": "Hello",
            "target_language": "xyz",
        })
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["success"] is False
        assert data["code"] == "INVALID_LANGUAGE"

    def test_text_too_long_returns_400(self, client):
        resp = client.post("/api/translate", json={
            "text": "a" * 5001,
            "target_language": "fr",
        })
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["success"] is False
        assert data["code"] == "TEXT_TOO_LONG"

    def test_text_at_limit_succeeds(self, client):
        resp = client.post("/api/translate", json={
            "text": "a" * 5000,
            "target_language": "fr",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_invalid_json_returns_400(self, client):
        resp = client.post("/api/translate",
                           data="not json",
                           content_type="application/json")
        assert resp.status_code == 400

    def test_html_tags_stripped(self, client):
        resp = client.post("/api/translate", json={
            "text": "<script>alert('xss')</script>Hello",
            "target_language": "fr",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_special_characters_accepted(self, client):
        resp = client.post("/api/translate", json={
            "text": "Hello! 🎉 How's it going? café résumé",
            "target_language": "fr",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_unicode_text_accepted(self, client):
        resp = client.post("/api/translate", json={
            "text": "こんにちは世界",
            "target_language": "fr",
        })
        assert resp.status_code == 200
        assert resp.get_json()["success"] is True

    def test_model_error_returns_500(self, client):
        error_result = {
            "success": False,
            "error": "Translation error: something broke",
            "code": "MODEL_ERROR",
        }
        with patch("app.translate_text", return_value=error_result):
            resp = client.post("/api/translate", json={
                "text": "Hello",
                "target_language": "fr",
            })
            assert resp.status_code == 500
            data = resp.get_json()
            assert data["success"] is False
            assert data["code"] == "MODEL_ERROR"

    def test_all_20_language_codes_accepted(self, client):
        codes = ["fr", "es", "de", "pt", "it", "nl", "ru", "zh",
                 "ja", "ko", "ar", "hi", "tr", "pl", "sv", "da",
                 "no", "fi", "el", "th"]
        for code in codes:
            resp = client.post("/api/translate", json={
                "text": "Hello",
                "target_language": code,
            })
            assert resp.status_code == 200, f"Failed for language code: {code}"
