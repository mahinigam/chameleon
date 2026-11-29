# Chrome Web Store Listing — Chameleon

**Last Updated:** 2026-11-29  
**Version:** 1.0.1

## Store Listing

- **Title:** Chameleon — Color Picker
- **Short Description (≤132 chars):**  
  One-click screen & page color picker for HEX, RGB, HSL, OKLCH, CMYK, harmonies, and WCAG contrast.
- **Category:** Developer Tools / Design
- **Language:** English

### Detailed Description
Chameleon lets you pick any color on a webpage or anywhere on your screen with a single click, then inspect every detail in a warm, tactile side panel.

- **One-Click Page Loupe & Screen Eyedropper:** Click the toolbar icon to activate an 11×11 pixel magnifier on the current tab, or use the built-in Screen Eyedropper to sample pixels anywhere on your display.
- **All Essential Color Formats:** Copy HEX, HEX8, RGB, RGB %, HSL, HSV, CMYK, OKLCH, CIELAB, XYZ, and CSS variables in one click.
- **Dynamic WCAG Contrast:** Check AA and AAA accessibility against white, dark charcoal, or any custom background color, with instant foreground/background swapping.
- **Harmonies, Scales & Vision Checks:** Explore complementary, analogous, triadic, split-complementary, and tetradic harmonies, tints/shades/tones, and Protanopia/Deuteranopia/Tritanopia previews.
- **Export & History:** Export palettes as CSS custom properties or JSON, and revisit up to 48 recent picks.

## Permissions Justification

| Permission | Justification |
|---|---|
| `sidePanel` | Displays the color studio alongside the active webpage so picked colors and details remain visible while browsing. |
| `tabs` | Reads the active tab ID and captures the visible tab viewport (`captureVisibleTab`) when the user clicks the extension icon to sample a pixel. |
| `scripting` | Injects the on-page magnifying loupe overlay into the active tab only when triggered by the user. |
| `storage` | Saves the user's recently picked colors locally (`chrome.storage.local`) across browser sessions. |
| `<all_urls>` (host permission) | Allows the user to activate the on-page color picker and capture visible pixels on any website they visit. |

## Privacy & Data Use

- **Data Collected:** None. All color sampling, screenshots, and calculations happen strictly in memory on the user's device.
- **Data Shared / Sold:** None. No analytics, tracking, or external network requests are made.
- **Local Storage:** Stores only the user's picked color history locally via `chrome.storage.local`.

## Version History

- **v1.0.1 (2026-11-29):** Updated extension title, subtitle, and store metadata to `Chameleon — Color Picker`.
- **v1.0.0 (2026-11-29):** Initial release with one-click on-page magnifying loupe, system-wide EyeDropper, universal perceptual color naming, OKLCH/LAB/CMYK/HSL/RGB/HEX formats, dynamic WCAG contrast checker, harmonies, tints/shades/tones, vision simulation, and CSS/JSON export.
