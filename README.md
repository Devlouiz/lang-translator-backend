# SlashTranslate

SlashTranslate is a Chrome extension that lets users translate outgoing messages in any web-based communication tool (Gmail, Intercom, Zendesk, Slack, etc.) by appending a simple slash command (e.g., `/fr`, `/spanish`) to the end of their message. The extension detects the command, translates the message via a Flask backend running Meta's NLLB-200 model locally using the Hugging Face Transformers library, and replaces the original text with the translated version — all without leaving the compose window.

## Quick Start

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

### Extension
1. Open `chrome://extensions` in Chrome
2. Enable "Developer mode"
3. Click "Load unpacked" and select the `extension/` directory
