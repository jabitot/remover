# 🚀 Quick Start Guide

## Step 1: Generate Icons (REQUIRED!)

The extension WILL NOT load without icons. Choose one method:

### Option A: Using ImageMagick
```bash
cd assets/icons/
convert -size 16x16 xc:#8b5cf6 icon16.png
convert -size 48x48 xc:#8b5cf6 icon48.png
convert -size 128x128 xc:#8b5cf6 icon128.png
```

### Option B: Download Placeholders
```bash
cd assets/icons/
curl -o icon16.png "https://via.placeholder.com/16/8b5cf6"
curl -o icon48.png "https://via.placeholder.com/48/8b5cf6"
curl -o icon128.png "https://via.placeholder.com/128/8b5cf6"
```

### Option C: Any Image Editor
Create 3 PNG files (16px, 48px, 128px) with purple background.

## Step 2: Install Extension

1. Open Chrome: `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select this folder
5. Done! ✅

## Step 3: Quick Test

1. Click extension icon
2. Paste text
3. Click "Detect"
4. Click "Remove & Copy"
5. Works? ✅

## Full Testing Guide

See: `../CHROME_EXTENSION_TESTING_GUIDE.md`

## Need Help?

- Check console (F12) for errors
- Verify icons exist: `ls assets/icons/*.png`
- Read README.md for details
