# Unit tests for the language mapping module.

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from languages import LANGUAGE_MAP, LANGUAGE_INFO


class TestLanguageMap:
    """Test that all 20 languages and their aliases resolve correctly."""

    def test_map_has_60_entries(self):
        # 20 languages x 3 aliases each (short code, full name, native)
        assert len(LANGUAGE_MAP) == 60

    def test_info_has_20_languages(self):
        assert len(LANGUAGE_INFO) == 20

    def test_short_codes_resolve(self):
        expected = {
            "fr": "fra_Latn", "es": "spa_Latn", "de": "deu_Latn",
            "pt": "por_Latn", "it": "ita_Latn", "nl": "nld_Latn",
            "ru": "rus_Cyrl", "zh": "zho_Hans", "ja": "jpn_Jpan",
            "ko": "kor_Hang", "ar": "arb_Arab", "hi": "hin_Deva",
            "tr": "tur_Latn", "pl": "pol_Latn", "sv": "swe_Latn",
            "da": "dan_Latn", "no": "nob_Latn", "fi": "fin_Latn",
            "el": "ell_Grek", "th": "tha_Thai",
        }
        for code, flores in expected.items():
            assert LANGUAGE_MAP[code] == flores, f"{code} -> expected {flores}"

    def test_full_names_resolve(self):
        names = [
            "french", "spanish", "german", "portuguese", "italian",
            "dutch", "russian", "chinese", "japanese", "korean",
            "arabic", "hindi", "turkish", "polish", "swedish",
            "danish", "norwegian", "finnish", "greek", "thai",
        ]
        for name in names:
            assert name in LANGUAGE_MAP, f"{name} not in LANGUAGE_MAP"

    def test_native_names_resolve(self):
        native_names = [
            "français", "español", "deutsch", "português", "italiano",
            "nederlands", "русский", "中文", "日本語", "한국어",
            "العربية", "हिन्दी", "türkçe", "polski", "svenska",
            "dansk", "norsk", "suomi", "ελληνικά", "ไทย",
        ]
        for name in native_names:
            assert name in LANGUAGE_MAP, f"{name} not in LANGUAGE_MAP"

    def test_all_short_codes_in_info(self):
        info_codes = {lang["code"] for lang in LANGUAGE_INFO}
        expected_codes = {"fr", "es", "de", "pt", "it", "nl", "ru", "zh",
                          "ja", "ko", "ar", "hi", "tr", "pl", "sv", "da",
                          "no", "fi", "el", "th"}
        assert info_codes == expected_codes

    def test_info_aliases_all_in_map(self):
        for lang in LANGUAGE_INFO:
            assert lang["code"] in LANGUAGE_MAP
            for alias in lang["aliases"]:
                assert alias in LANGUAGE_MAP, f"alias '{alias}' not in LANGUAGE_MAP"

    def test_invalid_code_not_in_map(self):
        assert "xyz" not in LANGUAGE_MAP
        assert "klingon" not in LANGUAGE_MAP
        assert "" not in LANGUAGE_MAP
