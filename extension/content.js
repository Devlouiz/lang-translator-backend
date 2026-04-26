// Content script for SlashTranslate.
// Injected into every page. Detects text input fields, monitors for slash commands,
// triggers translation, and manages UI overlays (loader, toasts, undo).

(function () {
  "use strict";

  // ============================================================
  // Platform-specific selectors for input field detection
  // ============================================================

  // Gmail compose window
  const GMAIL_SELECTOR =
    'div[aria-label="Message Body"][contenteditable="true"]';

  // Intercom composer selectors
  const INTERCOM_SELECTORS = [
    'div[contenteditable="true"][data-intercom-target]',
    'div.intercom-composer-body[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]',
  ];

  // Generic fallback selectors
  const GENERIC_SELECTORS = [
    "textarea",
    'input[type="text"]',
    '[contenteditable="true"]',
  ];

  // All selectors combined for querySelectorAll
  const ALL_SELECTORS = [
    GMAIL_SELECTOR,
    ...INTERCOM_SELECTORS,
    ...GENERIC_SELECTORS,
  ].join(", ");

  // Slash command regex — matches /code at the end of text
  const SLASH_PATTERN = /\/(\w{2,20})\s*$/;

  // Track fields we've already attached listeners to
  const monitoredFields = new WeakSet();

  // Track fields currently being translated to prevent double-triggers
  const translatingFields = new WeakSet();

  // Debounce timers per field to prevent rapid successive translations
  const debounceTimers = new WeakMap();
  const DEBOUNCE_MS = 300;

  // Maximum text length (must match backend MAX_TEXT_LENGTH)
  const MAX_TEXT_LENGTH = 5000;

  // ============================================================
  // Text field helpers — work for both contenteditable and inputs
  // ============================================================

  /**
   * Get the text content from a field.
   * Handles contenteditable divs (innerText) and standard inputs (value).
   */
  function getFieldText(field) {
    if (
      field.tagName === "TEXTAREA" ||
      (field.tagName === "INPUT" && field.type === "text")
    ) {
      return field.value;
    }
    // contenteditable div
    return field.innerText;
  }

  /**
   * Set the text content of a field.
   * Handles contenteditable divs (innerHTML with line breaks) and standard inputs (value).
   */
  function setFieldText(field, text) {
    if (
      field.tagName === "TEXTAREA" ||
      (field.tagName === "INPUT" && field.type === "text")
    ) {
      field.value = text;
      // Dispatch input event so the host site detects the change
      field.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    // contenteditable div — convert newlines to <br> for proper display
    field.innerHTML = text
      .split("\n")
      .map((line) => `<div>${line || "<br>"}</div>`)
      .join("");
    // Dispatch input event
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // ============================================================
  // Input field detection and monitoring
  // ============================================================

  /**
   * Scan the DOM for input fields and attach listeners to new ones.
   */
  function detectInputFields() {
    const fields = document.querySelectorAll(ALL_SELECTORS);
    fields.forEach((field) => {
      if (!monitoredFields.has(field)) {
        monitoredFields.add(field);
        attachFieldListeners(field);
        console.log("[SlashTranslate] Detected input field:", field.tagName, field.getAttribute("aria-label") || field.className || "");
      }
    });
  }

  /**
   * Attach keydown listener to a detected input field.
   * Translation triggers on Tab key after a valid slash command.
   */
  function attachFieldListeners(field) {
    field.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        const text = getFieldText(field);
        const match = text.match(SLASH_PATTERN);
        if (match) {
          e.preventDefault();
          e.stopPropagation();
          const langCode = match[1].toLowerCase();

          // Debounce rapid successive Tab presses
          const existing = debounceTimers.get(field);
          if (existing) clearTimeout(existing);
          debounceTimers.set(
            field,
            setTimeout(() => {
              debounceTimers.delete(field);
              triggerTranslation(field, text, langCode);
            }, DEBOUNCE_MS)
          );
        }
      }
    });
  }

  // ============================================================
  // Translation flow
  // ============================================================

  /**
   * Generate a unique identifier for a field (used for cache keying).
   */
  function getFieldId(field) {
    if (field.id) return field.id;
    if (field.name) return field.name;
    // Build a path-based key from the DOM position
    const path = [];
    let el = field;
    while (el && el !== document.body) {
      const parent = el.parentElement;
      if (parent) {
        const index = Array.from(parent.children).indexOf(el);
        path.unshift(`${el.tagName}[${index}]`);
      }
      el = parent;
    }
    return path.join(">");
  }

  /**
   * Trigger translation for a field.
   * Extracts the message (minus slash command), validates the language,
   * sends to background worker, and replaces text on success.
   */
  async function triggerTranslation(field, fullText, langCode) {
    // Prevent double-triggers on the same field
    if (translatingFields.has(field)) return;

    // Validate language code against client-side map
    if (typeof isValidLanguageCode === "function" && !isValidLanguageCode(langCode)) {
      showErrorToast(field, `Unsupported language: /${langCode}`);
      // Strip the slash command but preserve the message
      const messageText = fullText.replace(SLASH_PATTERN, "").trimEnd();
      if (messageText !== fullText) {
        setFieldText(field, messageText);
      }
      return;
    }

    // Extract the message text (strip the slash command)
    const messageText = fullText.replace(SLASH_PATTERN, "").trimEnd();

    if (!messageText) {
      showErrorToast(field, "Please type a message before translating.");
      setFieldText(field, "");
      return;
    }

    // Check text length limit
    if (messageText.length > MAX_TEXT_LENGTH) {
      showErrorToast(field, `Message is too long (${messageText.length}/${MAX_TEXT_LENGTH} chars). Please shorten it.`);
      return;
    }

    // Get display name for the language
    const langName =
      typeof getLanguageName === "function"
        ? getLanguageName(langCode) || langCode
        : langCode;

    // Mark as translating and show loader
    translatingFields.add(field);
    showLoader(field, langName);

    try {
      // Send translation request to the background service worker
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            action: "translate",
            text: messageText,
            targetLanguage: langCode,
          },
          (resp) => {
            resolve(resp);
          }
        );
      });

      hideLoader(field);

      if (response && response.success) {
        // Cache original text for undo
        const fieldId = getFieldId(field);
        cacheTranslation(fieldId, messageText, response.translatedText, langCode);

        // Track last translation for Ctrl+Z interception
        lastTranslatedField = field;
        lastTranslatedFieldId = fieldId;

        // Replace text with translation
        setFieldText(field, response.translatedText);
        showSuccessToast(field, langName, fieldId);
      } else {
        // On error: preserve original text (strip slash command)
        setFieldText(field, messageText);
        const errorMsg =
          response && response.error
            ? response.error
            : "Translation failed. Try again.";
        showErrorToast(field, errorMsg);
      }
    } catch (err) {
      hideLoader(field);
      setFieldText(field, messageText);
      showErrorToast(field, "Cannot connect to translation server.");
    } finally {
      translatingFields.delete(field);
    }
  }

  // ============================================================
  // Translation cache and undo system
  // ============================================================

  const translationCache = new Map();

  // Track the last translated field and its ID for Ctrl+Z interception
  let lastTranslatedField = null;
  let lastTranslatedFieldId = null;

  function cacheTranslation(fieldId, originalText, translatedText, langCode) {
    translationCache.set(fieldId, {
      originalText,
      translatedText,
      targetLanguage: langCode,
      timestamp: Date.now(),
    });
  }

  // ============================================================
  // UI — loader and toast elements injected into the DOM
  // ============================================================

  // Remove any existing SlashTranslate overlay near a field
  function clearOverlays(field) {
    const parent = field.parentElement || document.body;
    parent
      .querySelectorAll(".slashtranslate-pill")
      .forEach((el) => el.remove());
  }

  // Position an overlay pill just below the target field
  function positionBelow(pill, field) {
    const parent = field.parentElement || document.body;
    // Ensure the parent is positioned so absolute children anchor to it
    const parentPos = getComputedStyle(parent).position;
    if (parentPos === "static") {
      parent.style.position = "relative";
    }
    pill.style.bottom = "-36px";
    pill.style.left = "8px";
    parent.appendChild(pill);
    // Trigger reflow then fade in
    requestAnimationFrame(() => pill.classList.add("visible"));
  }

  // Auto-dismiss helper — fades out then removes the element
  function autoDismiss(pill, ms) {
    return setTimeout(() => {
      pill.classList.remove("visible");
      setTimeout(() => pill.remove(), 220);
    }, ms);
  }

  /**
   * Show the translating loader below the field.
   */
  function showLoader(field, langName) {
    clearOverlays(field);
    const pill = document.createElement("div");
    pill.className = "slashtranslate-pill slashtranslate-loader";
    const spinner = document.createElement("span");
    spinner.className = "slashtranslate-spinner";
    const label = document.createElement("span");
    label.textContent = ` Translating to ${langName}...`;
    pill.appendChild(spinner);
    pill.appendChild(label);
    positionBelow(pill, field);
  }

  /**
   * Remove the loader overlay.
   */
  function hideLoader(field) {
    clearOverlays(field);
  }

  /**
   * Show a green success toast with an Undo button.
   */
  function showSuccessToast(field, langName, fieldId) {
    clearOverlays(field);
    const pill = document.createElement("div");
    pill.className = "slashtranslate-pill slashtranslate-success";

    const text = document.createElement("span");
    text.textContent = `Translated to ${langName} ✓`;

    const undoBtn = document.createElement("button");
    undoBtn.className = "slashtranslate-undo-btn";
    undoBtn.textContent = "Undo";
    undoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      performUndo(field, fieldId);
    });

    pill.appendChild(text);
    pill.appendChild(undoBtn);
    positionBelow(pill, field);
    autoDismiss(pill, 4000);
  }

  /**
   * Show a red error toast.
   */
  function showErrorToast(field, message) {
    clearOverlays(field);
    const pill = document.createElement("div");
    pill.className = "slashtranslate-pill slashtranslate-error";
    pill.textContent = message;
    positionBelow(pill, field);
    autoDismiss(pill, 4000);
  }

  /**
   * Show a blue revert confirmation toast.
   */
  function showRevertToast(field) {
    clearOverlays(field);
    const pill = document.createElement("div");
    pill.className = "slashtranslate-pill slashtranslate-revert";
    pill.textContent = "Reverted to original";
    positionBelow(pill, field);
    autoDismiss(pill, 2000);
  }

  // ============================================================
  // Undo / Revert system
  // ============================================================

  /**
   * Restore original text from cache for a given field.
   * Clears the cache entry and resets the last-translated tracking.
   */
  function performUndo(field, fieldId) {
    const cached = translationCache.get(fieldId);
    if (cached) {
      setFieldText(field, cached.originalText);
      translationCache.delete(fieldId);
      // Clear last-translated tracking so subsequent Ctrl+Z goes to browser
      if (lastTranslatedFieldId === fieldId) {
        lastTranslatedField = null;
        lastTranslatedFieldId = null;
      }
      showRevertToast(field);
    }
  }

  /**
   * Intercept Ctrl+Z / Cmd+Z to undo the last SlashTranslate translation
   * before the browser's native undo fires.
   */
  document.addEventListener(
    "keydown",
    (e) => {
      const isUndo =
        (e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey;
      if (!isUndo) return;

      // Only intercept if the last action was a SlashTranslate translation
      // and the cache still has the entry (hasn't been undone already)
      if (
        lastTranslatedField &&
        lastTranslatedFieldId &&
        translationCache.has(lastTranslatedFieldId)
      ) {
        e.preventDefault();
        e.stopPropagation();
        performUndo(lastTranslatedField, lastTranslatedFieldId);
      }
    },
    true // Capture phase — fire before the browser's native undo
  );

  // ============================================================
  // MutationObserver — watches for dynamically loaded input fields
  // ============================================================

  const observer = new MutationObserver((mutations) => {
    let shouldScan = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        shouldScan = true;
        break;
      }
    }
    if (shouldScan) {
      detectInputFields();
    }
  });

  // Start observing the document for added nodes
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Initial scan on page load
  detectInputFields();

  console.log("[SlashTranslate] Content script loaded.");
})();
