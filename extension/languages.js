// Client-side language map for SlashTranslate
// Used for instant validation and display purposes (no FLORES codes needed).

const SUPPORTED_LANGUAGES = [
  { code: "fr", name: "French", native: "Français", aliases: ["french", "français"] },
  { code: "es", name: "Spanish", native: "Español", aliases: ["spanish", "español"] },
  { code: "de", name: "German", native: "Deutsch", aliases: ["german", "deutsch"] },
  { code: "pt", name: "Portuguese", native: "Português", aliases: ["portuguese", "português"] },
  { code: "it", name: "Italian", native: "Italiano", aliases: ["italian", "italiano"] },
  { code: "nl", name: "Dutch", native: "Nederlands", aliases: ["dutch", "nederlands"] },
  { code: "ru", name: "Russian", native: "Русский", aliases: ["russian", "русский"] },
  { code: "zh", name: "Chinese", native: "中文", aliases: ["chinese", "中文"] },
  { code: "ja", name: "Japanese", native: "日本語", aliases: ["japanese", "日本語"] },
  { code: "ko", name: "Korean", native: "한국어", aliases: ["korean", "한국어"] },
  { code: "ar", name: "Arabic", native: "العربية", aliases: ["arabic", "العربية"] },
  { code: "hi", name: "Hindi", native: "हिन्दी", aliases: ["hindi", "हिन्दी"] },
  { code: "tr", name: "Turkish", native: "Türkçe", aliases: ["turkish", "türkçe"] },
  { code: "pl", name: "Polish", native: "Polski", aliases: ["polish", "polski"] },
  { code: "sv", name: "Swedish", native: "Svenska", aliases: ["swedish", "svenska"] },
  { code: "da", name: "Danish", native: "Dansk", aliases: ["danish", "dansk"] },
  { code: "no", name: "Norwegian", native: "Norsk", aliases: ["norwegian", "norsk"] },
  { code: "fi", name: "Finnish", native: "Suomi", aliases: ["finnish", "suomi"] },
  { code: "el", name: "Greek", native: "Ελληνικά", aliases: ["greek", "ελληνικά"] },
  { code: "th", name: "Thai", native: "ไทย", aliases: ["thai", "ไทย"] },
];

// Build a Set of all valid language codes and aliases for fast lookup
const VALID_LANGUAGE_CODES = new Set();
SUPPORTED_LANGUAGES.forEach((lang) => {
  VALID_LANGUAGE_CODES.add(lang.code);
  lang.aliases.forEach((alias) => VALID_LANGUAGE_CODES.add(alias));
});

/**
 * Check if a slash command input is a valid language code.
 * @param {string} code - The language code to validate (case-insensitive).
 * @returns {boolean}
 */
function isValidLanguageCode(code) {
  return VALID_LANGUAGE_CODES.has(code.toLowerCase());
}

/**
 * Get the display name for a language code.
 * @param {string} code - The language code or alias.
 * @returns {string|null} The language display name, or null if not found.
 */
function getLanguageName(code) {
  const lower = code.toLowerCase();
  const lang = SUPPORTED_LANGUAGES.find(
    (l) => l.code === lower || l.aliases.includes(lower)
  );
  return lang ? lang.name : null;
}
