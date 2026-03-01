// Character limits for the extension
const CHAR_LIMITS = {
  FREE: 500,              // Same as web app free tier
  PREMIUM: Infinity       // For future premium version
};

// Cooldown duration in seconds
const COOLDOWN_SECONDS = 30;

// File size limits (50MB)
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Supported file types
const SUPPORTED_FILE_TYPES = {
  DOCX: '.docx',
  PAGES: '.pages'
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CHAR_LIMITS,
    COOLDOWN_SECONDS,
    MAX_FILE_SIZE,
    SUPPORTED_FILE_TYPES
  };
}
