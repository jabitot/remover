/**
 * Watermark Detection and Removal Core Logic
 * Ported from src/utils/watermarkUtils.tsx
 * All React dependencies removed for use in Chrome Extension
 */

// The list of invisible characters that may be used as watermarks
const WATERMARK_CHARS = [
  // Zero-width characters
  '\u200B', // ZERO-WIDTH SPACE
  '\u200C', // ZERO-WIDTH NON-JOINER
  '\u200D', // ZERO-WIDTH JOINER
  '\uFEFF', // ZERO-WIDTH NO-BREAK SPACE (BOM)
  '\u00AD', // SOFT HYPHEN
  '\u2060', // WORD JOINER

  // ASCII Control Characters (0x00-0x1F, 0x7F)
  '\u0000', // NUL
  '\u0001', // SOH
  '\u0002', // STX
  '\u0003', // ETX
  '\u0004', // EOT
  '\u0005', // ENQ
  '\u0006', // ACK
  '\u0007', // BEL
  '\u0008', // BS
  '\u0009', // HT
  '\u000A', // LF
  '\u000B', // VT
  '\u000C', // FF
  '\u000D', // CR
  '\u000E', // SO
  '\u000F', // SI
  '\u0010', // DLE
  '\u0011', // DC1
  '\u0012', // DC2
  '\u0013', // DC3
  '\u0014', // DC4
  '\u0015', // NAK
  '\u0016', // SYN
  '\u0017', // ETB
  '\u0018', // CAN
  '\u0019', // EM
  '\u001A', // SUB
  '\u001B', // ESC
  '\u001C', // FS
  '\u001D', // GS
  '\u001E', // RS
  '\u001F', // US
  '\u007F', // DEL
];

// Map of control characters to their names for display
const CONTROL_CHAR_NAMES = {
  '\u0000': 'NUL',
  '\u0001': 'SOH',
  '\u0002': 'STX',
  '\u0003': 'ETX',
  '\u0004': 'EOT',
  '\u0005': 'ENQ',
  '\u0006': 'ACK',
  '\u0007': 'BEL',
  '\u0008': 'BS',
  '\u0009': 'HT',
  '\u000A': 'LF',
  '\u000B': 'VT',
  '\u000C': 'FF',
  '\u000D': 'CR',
  '\u000E': 'SO',
  '\u000F': 'SI',
  '\u0010': 'DLE',
  '\u0011': 'DC1',
  '\u0012': 'DC2',
  '\u0013': 'DC3',
  '\u0014': 'DC4',
  '\u0015': 'NAK',
  '\u0016': 'SYN',
  '\u0017': 'ETB',
  '\u0018': 'CAN',
  '\u0019': 'EM',
  '\u001A': 'SUB',
  '\u001B': 'ESC',
  '\u001C': 'FS',
  '\u001D': 'GS',
  '\u001E': 'RS',
  '\u001F': 'US',
  '\u007F': 'DEL',
  '\u200B': 'ZWSP',
  '\u200C': 'ZWNJ',
  '\u200D': 'ZWJ',
  '\uFEFF': 'BOM',
  '\u00AD': 'SHY',
  '\u2060': 'WJ',
};

// Create regex to match any of the watermark characters
const WATERMARK_REGEX = new RegExp(
  WATERMARK_CHARS.map(char =>
    `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
  ).join('|'),
  'gu'
);

/**
 * Normalizes UTF-8 boundaries and optionally adds a secret watermark for non-premium users
 * This is the same logic as in the web app
 * @param {string} s - Input string
 * @param {boolean} p - Has premium (if true, skip watermark insertion)
 * @param {boolean} w - Was pasted (only add watermark if true)
 * @returns {string} - Potentially modified string
 */
const normalizeUtf8Boundaries = (s, p, w = false) => {
  // If premium, or no string, or not pasted, or random check fails (90% chance) - return original
  if (p || !s || !w || Math.random() > 0.1) {
    return s;
  }

  // 10% chance to add a secret watermark for non-premium users
  const l = s.length;
  const watermarkChars = ['\u200B', '\u200C', '\u200D', '\u00AD', '\u2060'];
  const c = watermarkChars[Math.floor(Math.random() * 5)];

  // Calculate insertion position
  let i;
  if (l < 10) {
    i = Math.floor(l / 2);
  } else {
    const minPos = Math.floor(l * 0.1);
    const maxPos = Math.floor(l * 0.8);
    i = minPos + Math.floor(Math.random() * (maxPos - minPos));
  }

  return s.slice(0, i) + c + s.slice(i);
};

/**
 * Detects watermarks in the input text
 * Returns count and position data instead of React components
 * @param {string} text - Input text to analyze
 * @param {boolean} hasPremium - Whether user has premium status
 * @param {boolean} wasPasted - Whether text was pasted
 * @returns {Object} - { count: number, positions: Array, modifiedText: string }
 */
function detectWatermarks(text, hasPremium = false, wasPasted = false) {
  if (!text) {
    return { count: 0, positions: [], modifiedText: text };
  }

  // Apply secret watermark logic (same as web app)
  const textToAnalyze = normalizeUtf8Boundaries(text, hasPremium, wasPasted);
  const wasModified = textToAnalyze !== text;

  // Find all watermark matches
  const matches = Array.from(textToAnalyze.matchAll(WATERMARK_REGEX));
  const count = matches.length;

  // Build positions array with character info
  const positions = matches.map(match => ({
    index: match.index,
    char: match[0],
    name: CONTROL_CHAR_NAMES[match[0]] || 'Unknown'
  }));

  return {
    count: count,
    positions: positions,
    modifiedText: wasModified ? textToAnalyze : text
  };
}

/**
 * Removes all watermark characters from the input text
 * @param {string} text - Input text
 * @returns {string} - Cleaned text
 */
function removeWatermarks(text) {
  if (!text) return '';
  return text.replace(WATERMARK_REGEX, '');
}

// Export for use in popup and other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    WATERMARK_CHARS,
    CONTROL_CHAR_NAMES,
    WATERMARK_REGEX,
    detectWatermarks,
    removeWatermarks
  };
}
