/**
 * Translations for Chrome Extension
 * Ported from src/utils/translations.ts
 * Simplified for extension use - only includes necessary strings
 */

const translations = {
  en: {
    // App
    appTitle: 'GPT Watermark Remover',

    // Tabs
    textTab: 'Text',
    documentTab: 'Document',

    // Text cleaning
    textPlaceholder: 'Paste your text here...',
    charCount: '{count} / 500 characters',
    detectButton: 'Detect Watermarks',
    removeButton: 'Remove & Copy',
    cooldownMessage: 'Wait {seconds}s before next detection',
    resultsFound: 'Found {count} watermark(s)',
    copied: 'Cleaned text copied!',
    noText: 'Please enter some text',
    processing: 'Processing...',

    // Document cleaning
    docUploadTitle: 'Choose Document',
    docCleanButton: 'Clean & Download',
    docProcessing: 'Processing document...',
    docSuccess: 'Document cleaned and downloaded!',
    docError: 'Error cleaning document',
    selectFile: 'Please select a file first',

    // File messages
    readingDoc: 'Reading document...',
    scanningChars: 'Scanning for invisible characters...',
    repackingDoc: 'Repacking document...',
    downloadReady: 'Download ready!',

    // Options
    optionsTitle: 'Settings',
    language: 'Language',
    theme: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAuto: 'Auto',
    features: 'Features',
    enableContextMenu: 'Enable context menu (right-click)',
    enableContentScript: 'Show "Clean" buttons on text fields',
    statistics: 'Statistics',
    totalDetections: 'Total detections',
    totalCleanings: 'Total cleanings',
    totalCharacters: 'Characters processed',
    resetStats: 'Reset Statistics',
    resetConfirm: 'Are you sure you want to reset all statistics?',
    settingsSaved: '✓ Settings saved',

    // Errors
    errorInvalidDocx: 'Invalid file type. Please upload a .docx file.',
    errorInvalidPages: 'Invalid file type. Please upload a .pages file.',
    errorCorrupted: 'The file appears to be corrupted.',
    errorEncrypted: 'Cannot process password-protected documents.',
    errorUnknown: 'An unknown error occurred.',
  },
  de: {
    // App
    appTitle: 'GPT Wasserzeichen-Entferner',

    // Tabs
    textTab: 'Text',
    documentTab: 'Dokument',

    // Text cleaning
    textPlaceholder: 'Fügen Sie hier Ihren Text ein...',
    charCount: '{count} / 500 Zeichen',
    detectButton: 'Wasserzeichen erkennen',
    removeButton: 'Entfernen & Kopieren',
    cooldownMessage: 'Warten Sie {seconds}s vor der nächsten Erkennung',
    resultsFound: '{count} Wasserzeichen gefunden',
    copied: 'Bereinigter Text kopiert!',
    noText: 'Bitte geben Sie einen Text ein',
    processing: 'Verarbeitung...',

    // Document cleaning
    docUploadTitle: 'Dokument auswählen',
    docCleanButton: 'Bereinigen & Herunterladen',
    docProcessing: 'Dokument wird verarbeitet...',
    docSuccess: 'Dokument bereinigt und heruntergeladen!',
    docError: 'Fehler beim Bereinigen des Dokuments',
    selectFile: 'Bitte wählen Sie zuerst eine Datei aus',

    // File messages
    readingDoc: 'Dokument wird gelesen...',
    scanningChars: 'Suche nach unsichtbaren Zeichen...',
    repackingDoc: 'Dokument wird neu gepackt...',
    downloadReady: 'Download bereit!',

    // Options
    optionsTitle: 'Einstellungen',
    language: 'Sprache',
    theme: 'Design',
    themeLight: 'Hell',
    themeDark: 'Dunkel',
    themeAuto: 'Auto',
    features: 'Funktionen',
    enableContextMenu: 'Kontextmenü aktivieren (Rechtsklick)',
    enableContentScript: '"Bereinigen"-Schaltflächen auf Textfeldern anzeigen',
    statistics: 'Statistiken',
    totalDetections: 'Gesamte Erkennungen',
    totalCleanings: 'Gesamte Bereinigungen',
    totalCharacters: 'Verarbeitete Zeichen',
    resetStats: 'Statistiken zurücksetzen',
    resetConfirm: 'Sind Sie sicher, dass Sie alle Statistiken zurücksetzen möchten?',
    settingsSaved: '✓ Einstellungen gespeichert',

    // Errors
    errorInvalidDocx: 'Ungültiger Dateityp. Bitte laden Sie eine .docx-Datei hoch.',
    errorInvalidPages: 'Ungültiger Dateityp. Bitte laden Sie eine .pages-Datei hoch.',
    errorCorrupted: 'Die Datei scheint beschädigt zu sein.',
    errorEncrypted: 'Passwortgeschützte Dokumente können nicht verarbeitet werden.',
    errorUnknown: 'Ein unbekannter Fehler ist aufgetreten.',
  }
};

/**
 * Get a translation by key with optional parameter replacement
 * @param {string} locale - The locale ('en' or 'de')
 * @param {string} key - The translation key
 * @param {Object} params - Parameters to replace in the translation
 * @returns {string} - The translated text
 */
function getTranslation(locale, key, params = {}) {
  let text = translations[locale]?.[key] || translations['en'][key] || key;

  // Replace parameters like {count}, {seconds}, etc.
  Object.keys(params).forEach(param => {
    text = text.replace(new RegExp(`{${param}}`, 'g'), params[param]);
  });

  return text;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    translations,
    getTranslation
  };
}
