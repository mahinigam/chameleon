# Chameleon — Color Picker

<p align="center">
  <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/chameleon-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/chameleon-light.svg" />
      <img alt="chameleon — adaptive editorial SVG plate" src="./assets/chameleon-light.svg" width="100%" />
    </picture>
</p>

A Manifest V3 Chrome extension for one-click screen and webpage color picking and full color inspection in the Chrome Side Panel.

## Features

- **One-Click Activation**: Click the toolbar icon (or press `Alt+Shift+C` / `⌥⇧C`) to open the side panel and immediately launch the on-page magnifying loupe.
- **On-Page Magnifying Loupe**: 11×11 pixel-grid zoom with HiDPI/Retina-accurate sampling, live HEX badge, and smooth `requestAnimationFrame` tracking.
- **System-Wide Screen Eyedropper**: Pick any pixel anywhere on your screen—including outside Chrome or on restricted browser pages—via the native `EyeDropper` API.
- **Universal Perceptual Color Naming**: Procedural OKLCH/HSL color naming covering all 16.7M+ sRGB coordinates.
- **Complete Color Formats (1-Click Copy)**: `HEX`, `HEX8`, `RGB`, `RGB %`, `HSL`, `HSV`, `CMYK`, `OKLCH`, `CIELAB`, `XYZ`, and CSS Custom Property snippets.
- **Dynamic WCAG 2.1 Contrast Checker**: Live contrast ratios and `AA` / `AAA` / `Large AA` badges against White, Charcoal, and any custom background color (with picker, HEX input, screen-pick, and FG/BG swap).
- **Color Harmonies & Scales**: Complementary, Analogous, Triadic, Split-Complementary, Tetradic harmonies, plus 5-step Tints, Shades, and Tones.
- **Vision Simulation**: Protanopia, Deuteranopia, and Tritanopia previews.
- **Palette Export & History**: 1-click **Copy CSS** (`:root` variables) or **Copy JSON** export, plus persistent recent color history (up to 48 picks).

## Installation (Developer Mode)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/mahinigam/chameleon.git
   ```
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `chameleon` folder.
5. Pin **Chameleon** to your toolbar and click it once to start picking!

## Project Structure

```
chameleon/
├── manifest.json              # Manifest V3 configuration
├── background/
│   └── service-worker.js      # Side panel & picker orchestration + storage
├── content/
│   ├── picker.js              # On-page HiDPI magnifying loupe
│   └── picker.css             # Claymorphic loupe & ripple styles
├── sidepanel/
│   ├── sidepanel.html         # Color studio markup
│   ├── sidepanel.css          # Sandy texture, claymorphism & animations
│   └── sidepanel.js           # Studio controller & EyeDropper integration
├── utils/
│   └── color.js               # Pure JS color math, WCAG, harmonies & naming
├── icons/                     # 16x16, 48x48, 128x128 RGBA PNG icons
├── CHROMEWEBSTORE.md          # Chrome Web Store listing & privacy metadata
└── LICENSE                    # MIT License
```

## Privacy

Chameleon processes all pixel sampling and color calculations **100% locally** in your browser. No browsing history, screenshots, or color data leave your device.

## License

MIT © 2026 [Mahi Nigam](https://github.com/mahinigam)
