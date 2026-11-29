/**
 * Chameleon Color Math & Universal Analysis Utility
 * Pure JavaScript color conversions, procedural perceptual color naming
 * covering all 16.7M+ sRGB colors, WCAG 2.1 contrast, harmonies,
 * tints/shades/tones, and color-blindness simulation.
 */
(function (root) {
  'use strict';

  const HUE_SECTORS = [
    { max: 8, name: 'Red' },
    { max: 18, name: 'Scarlet' },
    { max: 28, name: 'Terracotta' },
    { max: 38, name: 'Tangerine' },
    { max: 48, name: 'Amber' },
    { max: 58, name: 'Gold' },
    { max: 70, name: 'Yellow' },
    { max: 88, name: 'Chartreuse' },
    { max: 112, name: 'Lime' },
    { max: 138, name: 'Green' },
    { max: 158, name: 'Emerald' },
    { max: 174, name: 'Mint' },
    { max: 190, name: 'Teal' },
    { max: 205, name: 'Cyan' },
    { max: 222, name: 'Cerulean' },
    { max: 240, name: 'Azure' },
    { max: 258, name: 'Cobalt' },
    { max: 274, name: 'Indigo' },
    { max: 292, name: 'Violet' },
    { max: 312, name: 'Purple' },
    { max: 330, name: 'Magenta' },
    { max: 345, name: 'Rose' },
    { max: 361, name: 'Crimson' }
  ];

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function clampByte(val) {
    return Math.round(clamp(val, 0, 255));
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => clampByte(n).toString(16).padStart(2, '0').toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function hexToRgb(hex) {
    const clean = String(hex).trim().replace(/^#/, '');
    if (clean.length === 3) {
      return {
        r: parseInt(clean[0] + clean[0], 16),
        g: parseInt(clean[1] + clean[1], 16),
        b: parseInt(clean[2] + clean[2], 16)
      };
    }
    if (clean.length === 6 || clean.length === 8) {
      return {
        r: parseInt(clean.slice(0, 2), 16),
        g: parseInt(clean.slice(2, 4), 16),
        b: parseInt(clean.slice(4, 6), 16)
      };
    }
    return null;
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    const l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    return {
      h: Math.round(h),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function hslToRgb(h, s, l) {
    const hn = ((h % 360) + 360) % 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * ln - 1)) * sn;
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    const m = ln - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hn < 60) { r1 = c; g1 = x; }
    else if (hn < 120) { r1 = x; g1 = c; }
    else if (hn < 180) { g1 = c; b1 = x; }
    else if (hn < 240) { g1 = x; b1 = c; }
    else if (hn < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return {
      r: clampByte((r1 + m) * 255),
      g: clampByte((g1 + m) * 255),
      b: clampByte((b1 + m) * 255)
    };
  }

  function rgbToHsv(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    const s = max === 0 ? 0 : d / max;
    const v = max;

    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    return {
      h: Math.round(h),
      s: Math.round(s * 100),
      v: Math.round(v * 100)
    };
  }

  function rgbToCmyk(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const k = 1 - Math.max(rn, gn, bn);
    if (k >= 1 - 1e-6) {
      return { c: 0, m: 0, y: 0, k: 100 };
    }
    const c = (1 - rn - k) / (1 - k);
    const m = (1 - gn - k) / (1 - k);
    const y = (1 - bn - k) / (1 - k);
    return {
      c: Math.round(c * 100),
      m: Math.round(m * 100),
      y: Math.round(y * 100),
      k: Math.round(k * 100)
    };
  }

  function srgbToLinear(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb(c) {
    const clamped = clamp(c, 0, 1);
    const v = clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return clampByte(v * 255);
  }

  function rgbToXyz(r, g, b) {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);
    return {
      x: (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) * 100,
      y: (lr * 0.2126729 + lg * 0.7151522 + lb * 0.0721750) * 100,
      z: (lr * 0.0193339 + lg * 0.1191920 + lb * 0.9503041) * 100
    };
  }

  function rgbToLab(r, g, b) {
    const xyz = rgbToXyz(r, g, b);
    const xn = 95.047, yn = 100.0, zn = 108.883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(xyz.x / xn);
    const fy = f(xyz.y / yn);
    const fz = f(xyz.z / zn);
    return {
      l: 116 * fy - 16,
      a: 500 * (fx - fy),
      b: 200 * (fy - fz)
    };
  }

  function rgbToOklch(r, g, b) {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const okb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;

    const C = Math.hypot(a, okb);
    let H = (Math.atan2(okb, a) * 180) / Math.PI;
    if (H < 0) H += 360;

    return {
      l: Number((L * 100).toFixed(1)),
      c: Number(C.toFixed(3)),
      h: C < 0.0005 ? 0 : Number(H.toFixed(1))
    };
  }

  function getRelativeLuminance(r, g, b) {
    return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
  }

  function getContrastRatio(rgb1, rgb2) {
    const l1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
    const l2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
    const bright = Math.max(l1, l2);
    const dark = Math.min(l1, l2);
    return (bright + 0.05) / (dark + 0.05);
  }

  function getWcagRating(ratio) {
    return {
      ratio: Number(ratio.toFixed(2)),
      aaNormal: ratio >= 4.5,
      aaaNormal: ratio >= 7.0,
      aaLarge: ratio >= 3.0,
      aaaLarge: ratio >= 4.5
    };
  }

  /**
   * Procedural perceptual color naming covering all 16.7M+ sRGB colors
   * using OKLCH lightness/chroma and HSL hue sectors.
   */
  function describeColor(r, g, b, hsl, oklch) {
    if (r === 0 && g === 0 && b === 0) return 'Pure Black';
    if (r === 255 && g === 255 && b === 255) return 'Pure White';

    const L = oklch.l;
    const C = oklch.c;

    // Achromatic / near-neutral colors
    if (C < 0.022 || hsl.s < 7) {
      const tint = hsl.s >= 3
        ? (hsl.h <= 60 || hsl.h >= 300 ? 'Warm ' : 'Cool ')
        : '';
      if (L < 14) return `${tint}Obsidian`;
      if (L < 26) return `${tint}Charcoal`;
      if (L < 40) return `${tint}Graphite`;
      if (L < 56) return `${tint}Slate Gray`;
      if (L < 72) return `${tint}Stone Gray`;
      if (L < 86) return `${tint}Silver`;
      if (L < 95) return `${tint}Alabaster`;
      return `${tint}Ivory`;
    }

    let baseHue = 'Color';
    for (const sector of HUE_SECTORS) {
      if (hsl.h <= sector.max) {
        baseHue = sector.name;
        break;
      }
    }

    // Special natural earth & skin/sand tones
    if (hsl.h >= 22 && hsl.h <= 46 && C < 0.095) {
      if (L >= 75) baseHue = 'Sand';
      else if (L >= 52) baseHue = 'Camel';
      else if (L >= 32) baseHue = 'Umber';
      else baseHue = 'Espresso';
    } else if (hsl.h >= 12 && hsl.h <= 25 && L < 45 && C >= 0.07) {
      baseHue = 'Rust';
    } else if (hsl.h >= 75 && hsl.h <= 145 && C < 0.08 && L >= 45 && L <= 78) {
      baseHue = 'Sage';
    }

    let lightnessMod = '';
    if (L < 24) lightnessMod = 'Midnight ';
    else if (L < 38) lightnessMod = 'Deep ';
    else if (L < 50) lightnessMod = 'Dark ';
    else if (L > 86) lightnessMod = 'Pale ';
    else if (L > 74) lightnessMod = 'Light ';

    let chromaMod = '';
    if (C < 0.065) chromaMod = 'Muted ';
    else if (C < 0.105 && L > 65) chromaMod = 'Pastel ';
    else if (C > 0.21) chromaMod = 'Vivid ';
    else if (C > 0.16 && L > 55) chromaMod = 'Bright ';

    return `${lightnessMod}${chromaMod}${baseHue}`.trim();
  }

  function getTemperature(r, g, b, hsl) {
    if (hsl.s < 8) return 'Neutral';
    const h = hsl.h;
    if ((h >= 0 && h <= 65) || h >= 300) return 'Warm';
    if (h >= 150 && h <= 270) return 'Cool';
    return r >= b ? 'Warm-Neutral' : 'Cool-Neutral';
  }

  function buildHarmonies(hsl) {
    const makeSwatch = (hOffset, sVal = hsl.s, lVal = hsl.l) => {
      const hue = ((hsl.h + hOffset) % 360 + 360) % 360;
      const rgb = hslToRgb(hue, sVal, lVal);
      return {
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb
      };
    };

    return {
      complementary: [makeSwatch(0), makeSwatch(180)],
      analogous: [makeSwatch(-30), makeSwatch(0), makeSwatch(30)],
      triadic: [makeSwatch(0), makeSwatch(120), makeSwatch(240)],
      splitComplementary: [makeSwatch(0), makeSwatch(150), makeSwatch(210)],
      tetradic: [makeSwatch(0), makeSwatch(90), makeSwatch(180), makeSwatch(270)]
    };
  }

  function buildTintsShadesTones(r, g, b) {
    const tints = [];
    const shades = [];
    const tones = [];
    const steps = [0.2, 0.4, 0.6, 0.8, 0.92];
    const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);

    for (const t of steps) {
      const tr = clampByte(r + (255 - r) * t);
      const tg = clampByte(g + (255 - g) * t);
      const tb = clampByte(b + (255 - b) * t);
      tints.push({ hex: rgbToHex(tr, tg, tb), rgb: { r: tr, g: tg, b: tb } });

      const sr = clampByte(r * (1 - t));
      const sg = clampByte(g * (1 - t));
      const sb = clampByte(b * (1 - t));
      shades.push({ hex: rgbToHex(sr, sg, sb), rgb: { r: sr, g: sg, b: sb } });

      const nr = clampByte(r + (gray - r) * t);
      const ng = clampByte(g + (gray - g) * t);
      const nb = clampByte(b + (gray - b) * t);
      tones.push({ hex: rgbToHex(nr, ng, nb), rgb: { r: nr, g: ng, b: nb } });
    }

    return { tints, shades, tones };
  }

  function simulateColorBlindness(r, g, b) {
    const lr = srgbToLinear(r);
    const lg = srgbToLinear(g);
    const lb = srgbToLinear(b);

    const matrices = {
      protanopia: [
        [0.152286, 1.052583, -0.204868],
        [0.114503, 0.786281, 0.099216],
        [-0.003882, -0.048116, 1.051998]
      ],
      deuteranopia: [
        [0.367322, 0.860646, -0.227968],
        [0.280085, 0.672501, 0.047413],
        [-0.011820, 0.042940, 0.968881]
      ],
      tritanopia: [
        [1.255528, -0.076749, -0.178779],
        [-0.078411, 0.930809, 0.147602],
        [0.004733, 0.691367, 0.303900]
      ]
    };

    const out = {};
    for (const [key, m] of Object.entries(matrices)) {
      const sr = linearToSrgb(m[0][0] * lr + m[0][1] * lg + m[0][2] * lb);
      const sg = linearToSrgb(m[1][0] * lr + m[1][1] * lg + m[1][2] * lb);
      const sb = linearToSrgb(m[2][0] * lr + m[2][1] * lg + m[2][2] * lb);
      out[key] = { hex: rgbToHex(sr, sg, sb), rgb: { r: sr, g: sg, b: sb } };
    }
    return out;
  }

  function analyzeColor(r, g, b, customBg = null) {
    const rr = clampByte(r);
    const gg = clampByte(g);
    const bb = clampByte(b);

    const hex = rgbToHex(rr, gg, bb);
    const hsl = rgbToHsl(rr, gg, bb);
    const hsv = rgbToHsv(rr, gg, bb);
    const cmyk = rgbToCmyk(rr, gg, bb);
    const xyz = rgbToXyz(rr, gg, bb);
    const lab = rgbToLab(rr, gg, bb);
    const oklch = rgbToOklch(rr, gg, bb);
    const luminance = getRelativeLuminance(rr, gg, bb);
    const name = describeColor(rr, gg, bb, hsl, oklch);

    const contrastWhite = getWcagRating(getContrastRatio({ r: rr, g: gg, b: bb }, { r: 255, g: 255, b: 255 }));
    const contrastDark = getWcagRating(getContrastRatio({ r: rr, g: gg, b: bb }, { r: 26, g: 22, b: 20 }));
    const contrastCustom = customBg
      ? getWcagRating(getContrastRatio({ r: rr, g: gg, b: bb }, customBg))
      : null;

    const recommendedText = contrastWhite.ratio >= contrastDark.ratio ? '#FFFFFF' : '#1A1614';

    return {
      rgb: { r: rr, g: gg, b: bb },
      hex,
      name,
      temperature: getTemperature(rr, gg, bb, hsl),
      brightness: luminance > 0.35 ? 'Light' : 'Dark',
      luminance: Number(luminance.toFixed(3)),
      recommendedText,
      formats: {
        hex,
        hex8: `${hex}FF`,
        rgb: `rgb(${rr}, ${gg}, ${bb})`,
        rgbPercent: `rgb(${Math.round((rr / 255) * 100)}%, ${Math.round((gg / 255) * 100)}%, ${Math.round((bb / 255) * 100)}%)`,
        hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
        hsv: `hsv(${hsv.h}°, ${hsv.s}%, ${hsv.v}%)`,
        cmyk: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
        oklch: `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`,
        lab: `lab(${lab.l.toFixed(1)} ${lab.a.toFixed(1)} ${lab.b.toFixed(1)})`,
        xyz: `xyz(${xyz.x.toFixed(1)}, ${xyz.y.toFixed(1)}, ${xyz.z.toFixed(1)})`,
        cssVar: `--color-picked: ${hex};`
      },
      hsl,
      hsv,
      cmyk,
      oklch,
      lab: {
        l: Number(lab.l.toFixed(1)),
        a: Number(lab.a.toFixed(1)),
        b: Number(lab.b.toFixed(1))
      },
      xyz: {
        x: Number(xyz.x.toFixed(1)),
        y: Number(xyz.y.toFixed(1)),
        z: Number(xyz.z.toFixed(1))
      },
      contrast: {
        onWhite: contrastWhite,
        onDark: contrastDark,
        onCustom: contrastCustom
      },
      harmonies: buildHarmonies(hsl),
      scale: buildTintsShadesTones(rr, gg, bb),
      colorBlindness: simulateColorBlindness(rr, gg, bb)
    };
  }

  const api = {
    rgbToHex,
    hexToRgb,
    rgbToHsl,
    hslToRgb,
    rgbToHsv,
    rgbToCmyk,
    rgbToXyz,
    rgbToLab,
    rgbToOklch,
    getRelativeLuminance,
    getContrastRatio,
    getWcagRating,
    describeColor,
    analyzeColor
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.ChameleonColor = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
