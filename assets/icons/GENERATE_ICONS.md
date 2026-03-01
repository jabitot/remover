# How to Generate Icons

Since we cannot create PNG files directly in this environment, you have several options:

## Option 1: Use ImageMagick (if installed)

```bash
# Navigate to icons directory
cd chrome-extension/assets/icons/

# Create simple placeholder icons
convert -size 16x16 -background "#8b5cf6" -fill white -gravity center -pointsize 10 label:"✨" icon16.png
convert -size 48x48 -background "#8b5cf6" -fill white -gravity center -pointsize 32 label:"✨" icon48.png
convert -size 128x128 -background "#8b5cf6" -fill white -gravity center -pointsize 80 label:"✨" icon128.png
```

## Option 2: Convert from your existing logo

If you have the web app logo, convert it:

```bash
convert /path/to/your/logo.png -resize 16x16 icon16.png
convert /path/to/your/logo.png -resize 48x48 icon48.png
convert /path/to/your/logo.png -resize 128x128 icon128.png
```

## Option 3: Use an online converter

1. Go to https://www.favicon-generator.org/ or https://realfavicongenerator.net/
2. Upload any image (preferably your logo)
3. Download generated icons
4. Rename them to icon16.png, icon48.png, icon128.png

## Option 4: Create manually in any image editor

Open any image editor (GIMP, Photoshop, Figma, etc.) and create:
- 16×16px PNG
- 48×48px PNG
- 128×128px PNG

With purple background (#8b5cf6) and a white sparkle ✨ or your logo.

## Quick Test Without Icons

The extension will fail to load without icons. To test immediately, you can:

1. Create any 3 PNG files with the correct names (even blank ones)
2. Or use placeholder images from: https://via.placeholder.com/16, /48, /128
3. Save them as icon16.png, icon48.png, icon128.png

## Recommended Approach for Production

For the final version, use your actual logo from `public/logo.png` in the web app directory and create proper branded icons at all three sizes.
