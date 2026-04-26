// Background service worker for SlashTranslate.
// Acts as a bridge between the content script and the Flask backend.
// Handles message routing, fetch requests, and configuration storage.

const DEFAULT_BACKEND_URL = "http://localhost:5000";

// Get the backend URL from storage, falling back to default
async function getBackendUrl() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ backendUrl: DEFAULT_BACKEND_URL }, (result) => {
      resolve(result.backendUrl);
    });
  });
}

// Check if the extension is enabled
async function isExtensionEnabled() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ enabled: true }, (result) => {
      resolve(result.enabled);
    });
  });
}

// Handle messages from the content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "translate") {
    handleTranslation(request, sendResponse);
    return true; // Keep message channel open for async response
  }

  if (request.action === "getSettings") {
    getSettings().then(sendResponse);
    return true;
  }
});

// Error codes that should NOT be retried (client errors)
const NON_RETRYABLE = new Set([
  "EMPTY_TEXT",
  "INVALID_LANGUAGE",
  "TEXT_TOO_LONG",
  "EXTENSION_DISABLED",
]);

// Retry delays in ms (exponential backoff: 1s, 3s)
const RETRY_DELAYS = [1000, 3000];

// Send translation request to the Flask backend with retry logic
async function handleTranslation(request, sendResponse) {
  const enabled = await isExtensionEnabled();
  if (!enabled) {
    sendResponse({
      success: false,
      error: "SlashTranslate is disabled",
      code: "EXTENSION_DISABLED",
    });
    return;
  }

  const backendUrl = await getBackendUrl();
  let lastError = null;

  // Attempt up to 3 times (initial + 2 retries)
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    try {
      const response = await fetch(backendUrl + "/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: request.text,
          target_language: request.targetLanguage,
        }),
      });

      const data = await response.json();

      if (data.success) {
        sendResponse({
          success: true,
          translatedText: data.translated_text,
          sourceLanguage: data.source_language,
          targetLanguage: data.target_language,
        });
        return;
      }

      // Non-retryable error — fail immediately
      if (NON_RETRYABLE.has(data.code)) {
        sendResponse({
          success: false,
          error: data.error || "Translation failed",
          code: data.code || "MODEL_ERROR",
        });
        return;
      }

      // Retryable error — store and continue loop
      lastError = {
        error: data.error || "Translation failed",
        code: data.code || "MODEL_ERROR",
      };
    } catch (err) {
      // Network error — retryable
      lastError = {
        error: "Cannot connect to translation server",
        code: "NETWORK_ERROR",
      };
    }

    // Wait before retrying (if we have retries left)
    if (attempt < RETRY_DELAYS.length) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
    }
  }

  // All retries exhausted
  sendResponse({
    success: false,
    error: lastError ? lastError.error : "Translation failed after retries",
    code: lastError ? lastError.code : "MODEL_ERROR",
  });
}

// Return current settings to content script or popup
async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(
      { backendUrl: DEFAULT_BACKEND_URL, enabled: true },
      (result) => {
        resolve(result);
      }
    );
  });
}

// Initialize default settings on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get({ backendUrl: null, enabled: null }, (result) => {
    const defaults = {};
    if (result.backendUrl === null) defaults.backendUrl = DEFAULT_BACKEND_URL;
    if (result.enabled === null) defaults.enabled = true;
    if (Object.keys(defaults).length > 0) {
      chrome.storage.sync.set(defaults);
    }
  });
});
