# Extension Icons

## ✅ Icons Already Generated!

The extension icons have been created from your existing web app logo:

- ✅ **icon16.png** - 16×16px (toolbar icon)
- ✅ **icon48.png** - 48×48px (extension management)
- ✅ **icon128.png** - 128×128px (Chrome Web Store)

These were generated using:
```bash
convert public/logo.png -resize 16x16 chrome-extension/assets/icons/icon16.png
convert public/logo.png -resize 48x48 chrome-extension/assets/icons/icon48.png
convert public/logo.png -resize 128x128 chrome-extension/assets/icons/icon128.png
```

## If You Need to Regenerate

### From Existing Logo (Recommended)
```bash
cd /workspaces/GPTWatermarkRemover
convert public/logo.png -resize 16x16 chrome-extension/assets/icons/icon16.png
convert public/logo.png -resize 48x48 chrome-extension/assets/icons/icon48.png
convert public/logo.png -resize 128x128 chrome-extension/assets/icons/icon128.png
```

### Alternative: Use Favicon
```bash
convert public/favicon-96x96.png -resize 16x16 chrome-extension/assets/icons/icon16.png
convert public/favicon-96x96.png -resize 48x48 chrome-extension/assets/icons/icon48.png
convert public/favicon-96x96.png -resize 128x128 chrome-extension/assets/icons/icon128.png
```

### Alternative: Use Apple Touch Icon
```bash
convert public/apple-touch-icon.png -resize 16x16 chrome-extension/assets/icons/icon16.png
convert public/apple-touch-icon.png -resize 48x48 chrome-extension/assets/icons/icon48.png
convert public/apple-touch-icon.png -resize 128x128 chrome-extension/assets/icons/icon128.png
```

## Design Notes

The icons maintain your existing branding:
- Same logo/design as the web app
- Consistent visual identity
- Professional appearance
- Recognizable at all sizes

## No ImageMagick?

If `convert` command is not available, use an online tool:
1. Go to: https://www.iloveimg.com/resize-image
2. Upload `public/logo.png`
3. Resize to 16px, 48px, and 128px
4. Download and save in this directory
