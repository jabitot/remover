# GPT Watermark Remover - Chrome Extension

A free Chrome extension to detect and remove invisible AI watermarks from text and documents.

## Features

- ✨ **Text Watermark Detection** - Find invisible characters in pasted text
- 🧹 **Watermark Removal** - Clean text with one click
- 📄 **Document Cleaning** - Process .docx and .pages files
- 🌍 **Bilingual** - English and German support
- 🌙 **Dark Mode** - Light, dark, and auto themes
- 🎯 **Context Menu** - Right-click to clean selected text
- ⚡ **100% Offline** - All processing happens locally
- 🔒 **Privacy First** - No data sent to servers

## Installation

### From Source (Development)

1. Clone or download this repository
2. Generate extension icons (see `assets/icons/GENERATE_ICONS.md`)
3. Open Chrome and go to `chrome://extensions/`
4. Enable "Developer mode" (toggle in top right)
5. Click "Load unpacked"
6. Select the `chrome-extension` folder
7. The extension is now installed!

### From Chrome Web Store (Coming Soon)

The extension will be available on the Chrome Web Store once published.

## Usage

### Text Cleaning

1. Click the extension icon in the toolbar
2. Paste your text (max 500 characters)
3. Click "Detect Watermarks" to analyze
4. Click "Remove & Copy" to clean and copy to clipboard

**Cooldown**: 30 seconds between detections

### Document Cleaning

1. Click the extension icon
2. Switch to "Document" tab
3. Upload a .docx or .pages file (max 50MB)
4. Click "Clean & Download"
5. Cleaned document downloads automatically

### Context Menu

1. Select any text on a webpage
2. Right-click and choose "Remove AI Watermarks"
3. Cleaned text is copied to your clipboard

## Settings

Access settings by right-clicking the extension icon → Options

- **Language**: Switch between English and German
- **Theme**: Choose light, dark, or auto (system)
- **Features**: Enable/disable context menu and content scripts
- **Statistics**: View your usage stats

## Supported Watermark Types

The extension detects and removes:

- Zero-Width Space (U+200B)
- Zero-Width Non-Joiner (U+200C)
- Zero-Width Joiner (U+200D)
- Zero-Width No-Break Space (U+FEFF)
- Soft Hyphen (U+00AD)
- Word Joiner (U+2060)
- ASCII Control Characters (U+0000-U+001F, U+007F)

## Privacy & Security

- **100% Client-Side**: All processing happens in your browser
- **No Servers**: No data is sent to external servers
- **No Tracking**: No analytics or telemetry
- **No Storage**: Text is not saved anywhere
- **Open Source**: Code is transparent and auditable

## Technical Details

### Architecture

- **Manifest Version**: 3 (latest)
- **Popup**: 420×550px interface
- **Background**: Service worker for context menus
- **Content Scripts**: Injected for on-page cleaning
- **Storage**: chrome.storage.local and chrome.storage.sync

### Permissions

- `storage` - Save settings and statistics
- `activeTab` - Access current tab for context menu
- `downloads` - Save cleaned documents
- `contextMenus` - Add right-click menu option

### File Structure

```
chrome-extension/
├── manifest.json          # Extension configuration
├── popup/                 # Main popup UI
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── background/            # Background service worker
│   └── service-worker.js
├── content/               # Content scripts
│   ├── content-script.js
│   └── content-script.css
├── options/               # Settings page
│   ├── options.html
│   ├── options.css
│   └── options.js
├── shared/                # Shared business logic
│   ├── watermark-core.js
│   ├── docx-cleaner.js
│   ├── pages-cleaner.js
│   ├── translations.js
│   └── constants.js
├── lib/                   # Third-party libraries
│   └── jszip.min.js
├── assets/                # Icons and images
│   └── icons/
└── test-files/            # Test samples
```

## Development

### Testing Locally

1. Make changes to source files
2. Go to `chrome://extensions/`
3. Click the reload icon on the extension card
4. Test your changes

### Debugging

- **Popup**: Right-click popup → Inspect
- **Background**: Click "Inspect views: background page" on extension card
- **Content Script**: Use browser DevTools on any webpage
- **Options**: Right-click options page → Inspect

### Building for Production

No build step required - the extension runs directly from source files.

## Troubleshooting

### Extension won't load
- Check that all files are present
- Ensure icons are generated (see `assets/icons/GENERATE_ICONS.md`)
- Look for errors in `chrome://extensions/`

### Popup doesn't open
- Check for JavaScript errors in popup inspector
- Verify JSZip library is in `lib/` folder
- Ensure manifest.json is valid JSON

### Document cleaning fails
- Verify file is a valid .docx or .pages file
- Check file size is under 50MB
- Ensure file is not password-protected

### Context menu not appearing
- Check that "Enable context menu" is enabled in Options
- Verify you have text selected
- Right-click on selected text (not empty space)

## Known Limitations

- Text input limited to 500 characters (same as web app free tier)
- 30-second cooldown between detections
- Maximum document size: 50MB
- Password-protected documents not supported
- Binary IWA files in Pages documents not processed

## Comparison with Web App

| Feature | Web App | Extension |
|---------|---------|-----------|
| Text Detection | ✅ | ✅ |
| Text Removal | ✅ | ✅ |
| DOCX Cleaning | ✅ Premium | ✅ Free |
| Pages Cleaning | ✅ Premium | ✅ Free |
| Character Limit | 500/1500/∞ | 500 |
| Cooldown | 30s (non-premium) | 30s |
| Authentication | Required for premium | Not needed |
| Offline | No | ✅ Yes |
| Context Menu | No | ✅ Yes |

## Roadmap

- [ ] Publish to Chrome Web Store
- [ ] Add Firefox support
- [ ] PDF document support
- [ ] Batch processing for multiple files
- [ ] Optional premium features
- [ ] Integration with web app account

## Support

For issues or feature requests:
- Visit: https://gpt-watermark-remover.com/feature-request
- Or open an issue in the repository

## License

Proprietary - All rights reserved

## Credits

Based on the GPT Watermark Remover web application at https://gpt-watermark-remover.com

---

**Version**: 1.0.0
**Last Updated**: 2025-11-07
