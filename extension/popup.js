// Popup script for SlashTranslate settings UI.

const DEFAULT_BACKEND_URL = "http://localhost:5000";

// Supported languages — mirrored from languages.js for popup use
const LANGUAGES = [
  { code: "fr", name: "French", native: "Français" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "pt", name: "Portuguese", native: "Português" },
  { code: "it", name: "Italian", native: "Italiano" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "ru", name: "Russian", native: "Русский" },
  { code: "zh", name: "Chinese", native: "中文" },
  { code: "ja", name: "Japanese", native: "日本語" },
  { code: "ko", name: "Korean", native: "한국어" },
  { code: "ar", name: "Arabic", native: "العربية" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
  { code: "tr", name: "Turkish", native: "Türkçe" },
  { code: "pl", name: "Polish", native: "Polski" },
  { code: "sv", name: "Swedish", native: "Svenska" },
  { code: "da", name: "Danish", native: "Dansk" },
  { code: "no", name: "Norwegian", native: "Norsk" },
  { code: "fi", name: "Finnish", native: "Suomi" },
  { code: "el", name: "Greek", native: "Ελληνικά" },
  { code: "th", name: "Thai", native: "ไทย" },
];

// DOM elements
const backendUrlInput = document.getElementById("backendUrl");
const saveUrlBtn = document.getElementById("saveUrl");
const urlStatus = document.getElementById("urlStatus");
const enableToggle = document.getElementById("enableToggle");
const langBody = document.getElementById("langBody");
const langSearch = document.getElementById("langSearch");

// ---- Load saved settings ----

chrome.storage.sync.get(
  { backendUrl: DEFAULT_BACKEND_URL, enabled: true },
  (result) => {
    backendUrlInput.value = result.backendUrl;
    enableToggle.checked = result.enabled;
  }
);

// ---- Save backend URL ----

saveUrlBtn.addEventListener("click", () => {
  const url = backendUrlInput.value.trim();
  if (!url) {
    showStatus("Please enter a URL", true);
    return;
  }

  // Basic URL validation
  try {
    new URL(url);
  } catch {
    showStatus("Invalid URL format", true);
    return;
  }

  chrome.storage.sync.set({ backendUrl: url }, () => {
    showStatus("Saved ✓");
  });
});

// Allow Enter key to save
backendUrlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") saveUrlBtn.click();
});

function showStatus(msg, isError = false) {
  urlStatus.textContent = msg;
  urlStatus.className = "status-msg" + (isError ? " error" : "");
  setTimeout(() => {
    urlStatus.textContent = "";
  }, 3000);
}

// ---- Enable/disable toggle ----

enableToggle.addEventListener("change", () => {
  chrome.storage.sync.set({ enabled: enableToggle.checked });
});

// ---- Language table ----

function renderLanguages(filter = "") {
  const lower = filter.toLowerCase();
  const filtered = LANGUAGES.filter(
    (lang) =>
      !filter ||
      lang.code.includes(lower) ||
      lang.name.toLowerCase().includes(lower) ||
      lang.native.toLowerCase().includes(lower)
  );

  langBody.innerHTML = filtered
    .map(
      (lang) =>
        `<tr>
          <td><span class="lang-code">/${lang.code}</span></td>
          <td>${lang.name}</td>
          <td>${lang.native}</td>
        </tr>`
    )
    .join("");
}

langSearch.addEventListener("input", () => {
  renderLanguages(langSearch.value);
});

// Initial render
renderLanguages();
