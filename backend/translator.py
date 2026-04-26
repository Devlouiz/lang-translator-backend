# Translation engine using Meta's NLLB-200 model via Hugging Face Transformers.
# The model and tokenizer are loaded ONCE at module import (server startup)
# and held in memory for fast inference. No external API calls needed.

import os

# Disable the safetensors auto-conversion background thread that causes segfaults on Windows
os.environ["SAFETENSORS_FAST_GPU"] = "0"
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.environ["TRANSFORMERS_NO_ADVISORY_WARNINGS"] = "1"

import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

MODEL_ID = os.getenv("NLLB_MODEL", "facebook/nllb-200-distilled-600M")

# Detect GPU availability, fall back to CPU
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Using device: {device}")

# Load model and tokenizer ONCE at server startup.
# First run downloads the model (~2.4GB). Subsequent runs use cached weights.
print(f"Loading translation model: {MODEL_ID}...")
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForSeq2SeqLM.from_pretrained(
    MODEL_ID,
    use_safetensors=False,  # Avoid safetensors background thread that causes segfaults
).to(device)
print("Model loaded successfully.")


def translate_text(text, target_lang_code):
    """
    Translate text using the locally loaded NLLB model.

    Args:
        text: The source text to translate.
        target_lang_code: NLLB FLORES-200 code (e.g., "fra_Latn" for French).

    Returns:
        dict with success status and translated text or error info.
    """
    try:
        # Set source language to English (MVP assumption)
        tokenizer.src_lang = "eng_Latn"

        inputs = tokenizer(
            text, return_tensors="pt", truncation=True, max_length=512
        ).to(device)

        translated_tokens = model.generate(
            **inputs,
            forced_bos_token_id=tokenizer.convert_tokens_to_ids(target_lang_code),
            max_new_tokens=512,
        )

        translated = tokenizer.decode(translated_tokens[0], skip_special_tokens=True)

        return {
            "success": True,
            "translated_text": translated,
            "source_language": "en",
            "target_language": target_lang_code,
            "model_used": MODEL_ID,
        }
    except Exception as e:
        return {
            "success": False,
            "error": f"Translation error: {str(e)}",
            "code": "MODEL_ERROR",
        }


# Allow direct testing: python translator.py
if __name__ == "__main__":
    test_text = "Hello, how are you?"
    test_target = "fra_Latn"
    print(f'\nTest translation: "{test_text}" -> French ({test_target})')
    result = translate_text(test_text, test_target)
    print(f"Result: {result}")
