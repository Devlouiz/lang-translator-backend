# Flask API server for SlashTranslate.
# Provides /api/translate, /api/languages, and /api/health endpoints.

import re

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

from config import FLASK_PORT, FLASK_DEBUG, ALLOWED_ORIGINS, MAX_TEXT_LENGTH, RATE_LIMIT
from translator import translate_text
from languages import LANGUAGE_MAP, LANGUAGE_INFO

# Regex to strip HTML tags from input text
HTML_TAG_RE = re.compile(r"<[^>]+>")

app = Flask(__name__)

# Configure CORS — restrict to chrome-extension:// origins and localhost for dev
allowed = [origin.strip() for origin in ALLOWED_ORIGINS.split(",")]
allowed.extend(["http://localhost:*", "http://127.0.0.1:*"])
CORS(app, origins=allowed)

# Rate limiting: 30 requests/min per IP
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=[RATE_LIMIT],
    storage_uri="memory://",
)


@app.route("/api/translate", methods=["POST"])
def translate():
    """Translate text to the specified target language."""
    data = request.get_json(silent=True)
    if not data:
        return jsonify({
            "success": False,
            "error": "Invalid JSON body",
            "code": "EMPTY_TEXT",
        }), 400

    text = data.get("text", "").strip()
    # Sanitize: strip any HTML tags to prevent injection
    text = HTML_TAG_RE.sub("", text)
    target = data.get("target_language", "").lower().strip()

    # Validate: empty text
    if not text:
        return jsonify({
            "success": False,
            "error": "No text provided",
            "code": "EMPTY_TEXT",
        }), 400

    # Validate: text too long
    if len(text) > MAX_TEXT_LENGTH:
        return jsonify({
            "success": False,
            "error": f"Text exceeds {MAX_TEXT_LENGTH} character limit",
            "code": "TEXT_TOO_LONG",
        }), 400

    # Validate: unsupported language
    if target not in LANGUAGE_MAP:
        return jsonify({
            "success": False,
            "error": f"Unsupported language: {target}",
            "code": "INVALID_LANGUAGE",
        }), 400

    # Translate
    result = translate_text(text, LANGUAGE_MAP[target])

    if result["success"]:
        return jsonify(result), 200
    else:
        return jsonify(result), 500


@app.route("/api/languages", methods=["GET"])
def languages():
    """Return the list of supported languages."""
    return jsonify({"languages": LANGUAGE_INFO}), 200


@app.route("/api/health", methods=["GET"])
def health():
    """Health check endpoint for monitoring."""
    return jsonify({
        "status": "ok",
        "model": "facebook/nllb-200-distilled-600M",
        "version": "1.0.0",
    }), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=FLASK_PORT, debug=FLASK_DEBUG)
