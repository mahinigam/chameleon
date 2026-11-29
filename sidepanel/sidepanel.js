/**
 * Chameleon — Side Panel Controller
 * Renders full color analysis, handles EyeDropper & on-page picker triggers,
 * and syncs picked history via chrome.storage.
 */
(() => {
  const DEFAULT_COLOR = { r: 217, g: 119, b: 87 };

  const el = {
    btnPickPage: document.getElementById('btn-pick-page'),
    btnPickScreen: document.getElementById('btn-pick-screen'),
    noticeBanner: document.getElementById('notice-banner'),
    heroOrb: document.getElementById('hero-orb'),
    heroOrbHex: document.getElementById('hero-orb-hex'),
    colorName: document.getElementById('color-name'),
    colorSpacePill: document.getElementById('color-space-pill'),
    colorHexMain: document.getElementById('color-hex-main'),
    pillTemp: document.getElementById('pill-temp'),
    pillBright: document.getElementById('pill-bright'),
    pillLum: document.getElementById('pill-lum'),
    hexInput: document.getElementById('hex-input'),
    btnCopyMain: document.getElementById('btn-copy-main'),
    formatsGrid: document.getElementById('formats-grid'),
    contrastBgPicker: document.getElementById('contrast-bg-picker'),
    contrastBgHex: document.getElementById('contrast-bg-hex'),
    btnPickBg: document.getElementById('btn-pick-bg'),
    btnSwapContrast: document.getElementById('btn-swap-contrast'),
    contrastGrid: document.getElementById('contrast-grid'),
    harmoniesList: document.getElementById('harmonies-list'),
    btnExportCss: document.getElementById('btn-export-css'),
    btnExportJson: document.getElementById('btn-export-json'),
    tintsRow: document.getElementById('tints-row'),
    shadesRow: document.getElementById('shades-row'),
    tonesRow: document.getElementById('tones-row'),
    cvdGrid: document.getElementById('cvd-grid'),
    historyGrid: document.getElementById('history-grid'),
    btnClearHistory: document.getElementById('btn-clear-history'),
    toast: document.getElementById('toast')
  };

  let currentAnalysis = null;
  let customBgRgb = { r: 244, g: 236, b: 225 };
  let toastTimer = null;

  function showToast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1500);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label || text}`);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      showToast('Copy failed');
    }
  }

  function showNotice(msg) {
    if (!msg) {
      el.noticeBanner.classList.add('hidden');
      el.noticeBanner.textContent = '';
      return;
    }
    el.noticeBanner.textContent = msg;
    el.noticeBanner.classList.remove('hidden');
  }

  function createSwatchButton(hex, titlePrefix) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-pebble';
    btn.style.backgroundColor = hex;
    btn.title = `${titlePrefix ? titlePrefix + ': ' : ''}${hex} (Click to inspect)`;
    btn.addEventListener('click', () => {
      const rgb = globalThis.ChameleonColor.hexToRgb(hex);
      if (rgb) {
        renderColor(rgb.r, rgb.g, rgb.b, true);
        copyText(hex, hex);
      }
    });
    return btn;
  }

  function renderFormats(analysis) {
    const rows = [
      ['HEX', analysis.formats.hex],
      ['HEX8', analysis.formats.hex8],
      ['RGB', analysis.formats.rgb],
      ['RGB %', analysis.formats.rgbPercent],
      ['HSL', analysis.formats.hsl],
      ['HSV', analysis.formats.hsv],
      ['CMYK', analysis.formats.cmyk],
      ['OKLCH', analysis.formats.oklch],
      ['CIELAB', analysis.formats.lab],
      ['XYZ', analysis.formats.xyz],
      ['CSS Var', analysis.formats.cssVar]
    ];

    el.formatsGrid.innerHTML = '';
    for (const [label, value] of rows) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'format-row';

      const lbl = document.createElement('span');
      lbl.className = 'format-label';
      lbl.textContent = label;

      const val = document.createElement('span');
      val.className = 'format-value';
      val.textContent = value;

      btn.append(lbl, val);
      btn.addEventListener('click', () => copyText(value, label));
      el.formatsGrid.appendChild(btn);
    }
  }

  function renderContrast(analysis) {
    const customHex = globalThis.ChameleonColor.rgbToHex(customBgRgb.r, customBgRgb.g, customBgRgb.b);
    const items = [
      { title: 'On White', bg: '#FFFFFF', data: analysis.contrast.onWhite, wide: false },
      { title: 'On Charcoal', bg: '#1A1614', data: analysis.contrast.onDark, wide: false },
      { title: `On ${customHex}`, bg: customHex, data: analysis.contrast.onCustom, wide: true }
    ];

    el.contrastGrid.innerHTML = '';
    for (const item of items) {
      if (!item.data) continue;
      const box = document.createElement('div');
      box.className = `contrast-box${item.wide ? ' contrast-box-wide' : ''}`;

      const preview = document.createElement('div');
      preview.className = 'contrast-preview';
      preview.style.backgroundColor = item.bg;
      preview.style.color = analysis.hex;
      preview.textContent = item.wide ? 'Sample Heading & Body Text' : 'Aa Bb';

      const ratio = document.createElement('div');
      ratio.className = 'contrast-ratio';
      ratio.textContent = `${item.title} · ${item.data.ratio}:1`;

      const badges = document.createElement('div');
      badges.className = 'contrast-badges';

      const aa = document.createElement('span');
      aa.className = `wcag-pill ${item.data.aaNormal ? 'wcag-pass' : 'wcag-fail'}`;
      aa.textContent = item.data.aaNormal ? 'AA Pass' : 'AA Fail';

      const aaa = document.createElement('span');
      aaa.className = `wcag-pill ${item.data.aaaNormal ? 'wcag-pass' : 'wcag-fail'}`;
      aaa.textContent = item.data.aaaNormal ? 'AAA Pass' : 'AAA Fail';

      const aaLarge = document.createElement('span');
      aaLarge.className = `wcag-pill ${item.data.aaLarge ? 'wcag-pass' : 'wcag-fail'}`;
      aaLarge.textContent = item.data.aaLarge ? 'Large AA' : 'Large Fail';

      badges.append(aa, aaa, aaLarge);
      box.append(preview, ratio, badges);
      el.contrastGrid.appendChild(box);
    }
  }

  function renderHarmonies(analysis) {
    const groups = [
      ['Complementary', analysis.harmonies.complementary],
      ['Analogous', analysis.harmonies.analogous],
      ['Triadic', analysis.harmonies.triadic],
      ['Split-Comp', analysis.harmonies.splitComplementary],
      ['Tetradic', analysis.harmonies.tetradic]
    ];

    el.harmoniesList.innerHTML = '';
    for (const [label, swatches] of groups) {
      const row = document.createElement('div');
      row.className = 'harmony-row';

      const lbl = document.createElement('span');
      lbl.className = 'harmony-label';
      lbl.textContent = label;

      const strip = document.createElement('div');
      strip.className = 'swatch-strip';
      for (const sw of swatches) {
        strip.appendChild(createSwatchButton(sw.hex, label));
      }

      row.append(lbl, strip);
      el.harmoniesList.appendChild(row);
    }
  }

  function renderScale(analysis) {
    el.tintsRow.innerHTML = '';
    for (const sw of analysis.scale.tints) {
      el.tintsRow.appendChild(createSwatchButton(sw.hex, 'Tint'));
    }

    el.shadesRow.innerHTML = '';
    for (const sw of analysis.scale.shades) {
      el.shadesRow.appendChild(createSwatchButton(sw.hex, 'Shade'));
    }

    el.tonesRow.innerHTML = '';
    for (const sw of analysis.scale.tones) {
      el.tonesRow.appendChild(createSwatchButton(sw.hex, 'Tone'));
    }
  }

  function renderCvd(analysis) {
    const modes = [
      ['Protanopia', analysis.colorBlindness.protanopia],
      ['Deuteranopia', analysis.colorBlindness.deuteranopia],
      ['Tritanopia', analysis.colorBlindness.tritanopia]
    ];

    el.cvdGrid.innerHTML = '';
    for (const [label, sw] of modes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cvd-item';
      btn.title = `${label}: ${sw.hex} (Click to copy)`;

      const dot = document.createElement('span');
      dot.className = 'cvd-dot';
      dot.style.backgroundColor = sw.hex;

      const name = document.createElement('span');
      name.className = 'cvd-name';
      name.textContent = label;

      const hex = document.createElement('span');
      hex.className = 'cvd-hex';
      hex.textContent = sw.hex;

      btn.append(dot, name, hex);
      btn.addEventListener('click', () => copyText(sw.hex, label));
      el.cvdGrid.appendChild(btn);
    }
  }

  function renderHistory(history) {
    el.historyGrid.innerHTML = '';
    if (!history || history.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'history-empty';
      empty.textContent = 'No picked colors yet. Click anywhere on a page to start!';
      el.historyGrid.appendChild(empty);
      return;
    }

    for (const item of history) {
      el.historyGrid.appendChild(createSwatchButton(item.hex, 'Recent'));
    }
  }

  function renderColor(r, g, b, animate = false) {
    const analysis = globalThis.ChameleonColor.analyzeColor(r, g, b, customBgRgb);
    currentAnalysis = analysis;

    el.heroOrb.style.backgroundColor = analysis.hex;
    el.heroOrbHex.textContent = analysis.hex;
    el.heroOrbHex.style.color = analysis.recommendedText;

    if (animate) {
      el.heroOrb.classList.remove('pop');
      void el.heroOrb.offsetWidth;
      el.heroOrb.classList.add('pop');
    }

    el.colorName.textContent = analysis.name;
    el.colorSpacePill.textContent = `L ${analysis.oklch.l}% · C ${analysis.oklch.c}`;
    el.colorHexMain.textContent = analysis.hex;
    el.pillTemp.textContent = analysis.temperature;
    el.pillBright.textContent = analysis.brightness;
    el.pillLum.textContent = `Lum ${analysis.luminance}`;
    el.hexInput.value = analysis.hex;

    renderFormats(analysis);
    renderContrast(analysis);
    renderHarmonies(analysis);
    renderScale(analysis);
    renderCvd(analysis);
  }

  async function loadInitialState() {
    const [{ lastColor, colorHistory = [] }, { pickerNotice }] = await Promise.all([
      chrome.storage.local.get(['lastColor', 'colorHistory']),
      chrome.storage.session.get('pickerNotice')
    ]);

    if (pickerNotice && Date.now() - pickerNotice.at < 8000) {
      showNotice(pickerNotice.message);
    }

    if (lastColor) {
      renderColor(lastColor.r, lastColor.g, lastColor.b, false);
    } else {
      renderColor(DEFAULT_COLOR.r, DEFAULT_COLOR.g, DEFAULT_COLOR.b, false);
    }

    renderHistory(colorHistory);
  }

  el.btnPickPage.addEventListener('click', async () => {
    showNotice('');
    const res = await chrome.runtime.sendMessage({ type: 'CHAMELEON_START_FROM_PANEL' });
    if (!res?.ok) {
      const { pickerNotice } = await chrome.storage.session.get('pickerNotice');
      if (pickerNotice?.message) showNotice(pickerNotice.message);
    }
  });

  el.btnPickScreen.addEventListener('click', async () => {
    showNotice('');
    if (!('EyeDropper' in window)) {
      showNotice('Screen EyeDropper API is unavailable in this browser. Use "Pick on Page" instead.');
      return;
    }

    try {
      const eyeDropper = new window.EyeDropper();
      const result = await eyeDropper.open();
      const rgb = globalThis.ChameleonColor.hexToRgb(result.sRGBHex);
      if (rgb) {
        await chrome.runtime.sendMessage({
          type: 'CHAMELEON_COLOR_PICKED',
          r: rgb.r,
          g: rgb.g,
          b: rgb.b,
          sourceUrl: 'screen-eyedropper'
        });
        renderColor(rgb.r, rgb.g, rgb.b, true);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('EyeDropper failed:', err);
        showNotice('Could not open Screen Eyedropper.');
      }
    }
  });

  el.heroOrb.addEventListener('click', () => {
    if (currentAnalysis) copyText(currentAnalysis.hex, 'HEX');
  });

  el.btnCopyMain.addEventListener('click', () => {
    if (currentAnalysis) copyText(currentAnalysis.hex, 'HEX');
  });

  el.hexInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (/^#?[0-9a-fA-F]{6}$/.test(val)) {
      const rgb = globalThis.ChameleonColor.hexToRgb(val);
      if (rgb) renderColor(rgb.r, rgb.g, rgb.b, false);
    }
  });

  el.btnClearHistory.addEventListener('click', async () => {
    await chrome.storage.local.set({ colorHistory: [] });
    renderHistory([]);
    showToast('History cleared');
  });

  function setCustomBg(r, g, b) {
    customBgRgb = { r, g, b };
    const hex = globalThis.ChameleonColor.rgbToHex(r, g, b);
    el.contrastBgPicker.value = hex;
    el.contrastBgHex.value = hex;
    if (currentAnalysis) {
      renderColor(currentAnalysis.rgb.r, currentAnalysis.rgb.g, currentAnalysis.rgb.b, false);
    }
  }

  el.contrastBgPicker.addEventListener('input', (e) => {
    const rgb = globalThis.ChameleonColor.hexToRgb(e.target.value);
    if (rgb) setCustomBg(rgb.r, rgb.g, rgb.b);
  });

  el.contrastBgHex.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    if (/^#?[0-9a-fA-F]{6}$/.test(val)) {
      const rgb = globalThis.ChameleonColor.hexToRgb(val);
      if (rgb) setCustomBg(rgb.r, rgb.g, rgb.b);
    }
  });

  el.btnPickBg.addEventListener('click', async () => {
    if (!('EyeDropper' in window)) {
      showNotice('EyeDropper API is unavailable in this browser.');
      return;
    }
    try {
      const result = await new window.EyeDropper().open();
      const rgb = globalThis.ChameleonColor.hexToRgb(result.sRGBHex);
      if (rgb) setCustomBg(rgb.r, rgb.g, rgb.b);
    } catch (err) {
      if (err?.name !== 'AbortError') console.error('BG EyeDropper failed:', err);
    }
  });

  el.btnSwapContrast.addEventListener('click', () => {
    if (!currentAnalysis) return;
    const prevFg = { ...currentAnalysis.rgb };
    const prevBg = { ...customBgRgb };
    setCustomBg(prevFg.r, prevFg.g, prevFg.b);
    renderColor(prevBg.r, prevBg.g, prevBg.b, true);
  });

  el.btnExportCss.addEventListener('click', () => {
    if (!currentAnalysis) return;
    const lines = [
      ':root {',
      `  --color-base: ${currentAnalysis.hex};`,
      `  --color-complement: ${currentAnalysis.harmonies.complementary[1].hex};`,
      ...currentAnalysis.harmonies.triadic.map((s, i) => `  --color-triad-${i + 1}: ${s.hex};`),
      ...currentAnalysis.scale.tints.map((s, i) => `  --color-tint-${(i + 1) * 20}: ${s.hex};`),
      ...currentAnalysis.scale.shades.map((s, i) => `  --color-shade-${(i + 1) * 20}: ${s.hex};`),
      '}'
    ];
    copyText(lines.join('\n'), 'CSS palette');
  });

  el.btnExportJson.addEventListener('click', () => {
    if (!currentAnalysis) return;
    const payload = {
      name: currentAnalysis.name,
      hex: currentAnalysis.hex,
      formats: currentAnalysis.formats,
      harmonies: currentAnalysis.harmonies,
      scale: {
        tints: currentAnalysis.scale.tints.map((s) => s.hex),
        shades: currentAnalysis.scale.shades.map((s) => s.hex),
        tones: currentAnalysis.scale.tones.map((s) => s.hex)
      }
    };
    copyText(JSON.stringify(payload, null, 2), 'JSON palette');
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      if (changes.lastColor?.newValue) {
        const c = changes.lastColor.newValue;
        renderColor(c.r, c.g, c.b, true);
      }
      if (changes.colorHistory) {
        renderHistory(changes.colorHistory.newValue || []);
      }
    } else if (areaName === 'session' && changes.pickerNotice?.newValue) {
      showNotice(changes.pickerNotice.newValue.message);
    }
  });

  document.addEventListener('DOMContentLoaded', loadInitialState);
})();
