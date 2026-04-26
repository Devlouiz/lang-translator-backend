# Configuration loader for SlashTranslate backend.
# Loads environment variables from .env file.

import os
from dotenv import load_dotenv

load_dotenv()

NLLB_MODEL = os.getenv("NLLB_MODEL", "facebook/nllb-200-distilled-600M")
FLASK_PORT = int(os.getenv("FLASK_PORT", 5000))
FLASK_DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "chrome-extension://*")
MAX_TEXT_LENGTH = 5000
RATE_LIMIT = "30/minute"
