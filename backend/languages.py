# Language code mapping for SlashTranslate
# Maps all accepted slash inputs (short codes, full names, native names) to FLORES-200 codes
# used by the NLLB-200 translation model.

LANGUAGE_MAP = {
    # French
    "fr": "fra_Latn",
    "french": "fra_Latn",
    "français": "fra_Latn",

    # Spanish
    "es": "spa_Latn",
    "spanish": "spa_Latn",
    "español": "spa_Latn",

    # German
    "de": "deu_Latn",
    "german": "deu_Latn",
    "deutsch": "deu_Latn",

    # Portuguese
    "pt": "por_Latn",
    "portuguese": "por_Latn",
    "português": "por_Latn",

    # Italian
    "it": "ita_Latn",
    "italian": "ita_Latn",
    "italiano": "ita_Latn",

    # Dutch
    "nl": "nld_Latn",
    "dutch": "nld_Latn",
    "nederlands": "nld_Latn",

    # Russian
    "ru": "rus_Cyrl",
    "russian": "rus_Cyrl",
    "русский": "rus_Cyrl",

    # Chinese (Simplified)
    "zh": "zho_Hans",
    "chinese": "zho_Hans",
    "中文": "zho_Hans",

    # Japanese
    "ja": "jpn_Jpan",
    "japanese": "jpn_Jpan",
    "日本語": "jpn_Jpan",

    # Korean
    "ko": "kor_Hang",
    "korean": "kor_Hang",
    "한국어": "kor_Hang",

    # Arabic
    "ar": "arb_Arab",
    "arabic": "arb_Arab",
    "العربية": "arb_Arab",

    # Hindi
    "hi": "hin_Deva",
    "hindi": "hin_Deva",
    "हिन्दी": "hin_Deva",

    # Turkish
    "tr": "tur_Latn",
    "turkish": "tur_Latn",
    "türkçe": "tur_Latn",

    # Polish
    "pl": "pol_Latn",
    "polish": "pol_Latn",
    "polski": "pol_Latn",

    # Swedish
    "sv": "swe_Latn",
    "swedish": "swe_Latn",
    "svenska": "swe_Latn",

    # Danish
    "da": "dan_Latn",
    "danish": "dan_Latn",
    "dansk": "dan_Latn",

    # Norwegian
    "no": "nob_Latn",
    "norwegian": "nob_Latn",
    "norsk": "nob_Latn",

    # Finnish
    "fi": "fin_Latn",
    "finnish": "fin_Latn",
    "suomi": "fin_Latn",

    # Greek
    "el": "ell_Grek",
    "greek": "ell_Grek",
    "ελληνικά": "ell_Grek",

    # Thai
    "th": "tha_Thai",
    "thai": "tha_Thai",
    "ไทย": "tha_Thai",
}


# Structured language info for the /api/languages endpoint
LANGUAGE_INFO = [
    {"code": "fr", "name": "French", "native": "Français", "aliases": ["french", "français"]},
    {"code": "es", "name": "Spanish", "native": "Español", "aliases": ["spanish", "español"]},
    {"code": "de", "name": "German", "native": "Deutsch", "aliases": ["german", "deutsch"]},
    {"code": "pt", "name": "Portuguese", "native": "Português", "aliases": ["portuguese", "português"]},
    {"code": "it", "name": "Italian", "native": "Italiano", "aliases": ["italian", "italiano"]},
    {"code": "nl", "name": "Dutch", "native": "Nederlands", "aliases": ["dutch", "nederlands"]},
    {"code": "ru", "name": "Russian", "native": "Русский", "aliases": ["russian", "русский"]},
    {"code": "zh", "name": "Chinese", "native": "中文", "aliases": ["chinese", "中文"]},
    {"code": "ja", "name": "Japanese", "native": "日本語", "aliases": ["japanese", "日本語"]},
    {"code": "ko", "name": "Korean", "native": "한국어", "aliases": ["korean", "한국어"]},
    {"code": "ar", "name": "Arabic", "native": "العربية", "aliases": ["arabic", "العربية"]},
    {"code": "hi", "name": "Hindi", "native": "हिन्दी", "aliases": ["hindi", "हिन्दी"]},
    {"code": "tr", "name": "Turkish", "native": "Türkçe", "aliases": ["turkish", "türkçe"]},
    {"code": "pl", "name": "Polish", "native": "Polski", "aliases": ["polish", "polski"]},
    {"code": "sv", "name": "Swedish", "native": "Svenska", "aliases": ["swedish", "svenska"]},
    {"code": "da", "name": "Danish", "native": "Dansk", "aliases": ["danish", "dansk"]},
    {"code": "no", "name": "Norwegian", "native": "Norsk", "aliases": ["norwegian", "norsk"]},
    {"code": "fi", "name": "Finnish", "native": "Suomi", "aliases": ["finnish", "suomi"]},
    {"code": "el", "name": "Greek", "native": "Ελληνικά", "aliases": ["greek", "ελληνικά"]},
    {"code": "th", "name": "Thai", "native": "ไทย", "aliases": ["thai", "ไทย"]},
]
