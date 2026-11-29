/**
 * Chameleon — On-Page Magnifying Loupe Picker
 * Samples pixel-accurate colors from the captured tab screenshot.
 */
(() => {
  if (window.__chameleonPickerInstalled) {
    return;
  }
  window.__chameleonPickerInstalled = true;

  let activeCleanup = null;

  function toHex(r, g, b) {
    const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
    return `#${h(r)}${h(g)}${h(b)}`;
  }

  async function launchPicker(screenshotUrl) {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }

    const img = new Image();
    img.src = screenshotUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = img.naturalWidth;
    srcCanvas.height = img.naturalHeight;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    srcCtx.drawImage(img, 0, 0);

    const overlay = document.createElement('div');
    overlay.id = 'chameleon-picker-overlay';

    const hint = document.createElement('div');
    hint.id = 'chameleon-picker-hint';
    hint.innerHTML = '<span class="chameleon-dot"></span><span>Click anywhere to pick color &bull; Esc to cancel</span>';

    const loupe = document.createElement('div');
    loupe.id = 'chameleon-loupe';

    const ring = document.createElement('div');
    ring.id = 'chameleon-loupe-ring';

    const loupeCanvas = document.createElement('canvas');
    loupeCanvas.id = 'chameleon-loupe-canvas';
    loupeCanvas.width = 110;
    loupeCanvas.height = 110;
    const loupeCtx = loupeCanvas.getContext('2d');

    const badge = document.createElement('div');
    badge.id = 'chameleon-loupe-badge';

    const swatch = document.createElement('span');
    swatch.id = 'chameleon-loupe-swatch';

    const hexText = document.createElement('span');
    hexText.textContent = '#------';

    badge.append(swatch, hexText);
    ring.appendChild(loupeCanvas);
    loupe.append(ring, badge);
    overlay.append(hint, loupe);
    document.documentElement.appendChild(overlay);

    let lastClientX = window.innerWidth / 2;
    let lastClientY = window.innerHeight / 2;
    let rafId = null;

    function samplePixel(clientX, clientY) {
      const scaleX = srcCanvas.width / Math.max(1, window.innerWidth);
      const scaleY = srcCanvas.height / Math.max(1, window.innerHeight);
      const px = Math.min(srcCanvas.width - 1, Math.max(0, Math.round(clientX * scaleX)));
      const py = Math.min(srcCanvas.height - 1, Math.max(0, Math.round(clientY * scaleY)));
      const data = srcCtx.getImageData(px, py, 1, 1).data;
      return { r: data[0], g: data[1], b: data[2], px, py };
    }

    function renderLoupe() {
      rafId = null;
      const { r, g, b, px, py } = samplePixel(lastClientX, lastClientY);
      const hex = toHex(r, g, b);

      swatch.style.backgroundColor = hex;
      hexText.textContent = hex;

      // Draw 11x11 pixel grid magnified to 110x110
      const grid = 11;
      const half = Math.floor(grid / 2);
      const cell = 10;

      loupeCtx.imageSmoothingEnabled = false;
      loupeCtx.clearRect(0, 0, 110, 110);
      loupeCtx.drawImage(
        srcCanvas,
        px - half,
        py - half,
        grid,
        grid,
        0,
        0,
        110,
        110
      );

      // Subtle grid lines
      loupeCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      loupeCtx.lineWidth = 1;
      for (let i = 1; i < grid; i++) {
        loupeCtx.beginPath();
        loupeCtx.moveTo(i * cell, 0);
        loupeCtx.lineTo(i * cell, 110);
        loupeCtx.stroke();

        loupeCtx.beginPath();
        loupeCtx.moveTo(0, i * cell);
        loupeCtx.lineTo(110, i * cell);
        loupeCtx.stroke();
      }

      // Highlight center pixel
      loupeCtx.strokeStyle = '#FFFFFF';
      loupeCtx.lineWidth = 2;
      loupeCtx.strokeRect(half * cell + 1, half * cell + 1, cell - 2, cell - 2);
      loupeCtx.strokeStyle = 'rgba(54, 41, 30, 0.85)';
      loupeCtx.lineWidth = 1;
      loupeCtx.strokeRect(half * cell, half * cell, cell, cell);

      // Keep loupe within viewport bounds
      const offset = 22;
      let lx = lastClientX + offset;
      let ly = lastClientY + offset;
      if (lx + 140 > window.innerWidth) lx = lastClientX - 148;
      if (ly + 165 > window.innerHeight) ly = lastClientY - 170;

      loupe.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly)}px, 0)`;
    }

    function onMouseMove(e) {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(renderLoupe);
      }
    }

    function spawnRipple(x, y, hex) {
      const ripple = document.createElement('div');
      ripple.className = 'chameleon-pick-ripple';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.style.background = hex;
      document.documentElement.appendChild(ripple);
      setTimeout(() => ripple.remove(), 480);
    }

    async function onClick(e) {
      e.preventDefault();
      e.stopPropagation();
      const { r, g, b } = samplePixel(e.clientX, e.clientY);
      const hex = toHex(r, g, b);
      cleanup();
      spawnRipple(e.clientX, e.clientY, hex);

      try {
        await chrome.runtime.sendMessage({
          type: 'CHAMELEON_COLOR_PICKED',
          r,
          g,
          b,
          sourceUrl: window.location.href
        });
      } catch (err) {
        console.error('Chameleon message error:', err);
      }
    }

    function onContextMenu(e) {
      e.preventDefault();
      cleanup();
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
      }
    }

    function cleanup() {
      if (rafId) cancelAnimationFrame(rafId);
      overlay.removeEventListener('mousemove', onMouseMove);
      overlay.removeEventListener('click', onClick, true);
      overlay.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown, true);
      overlay.remove();
      activeCleanup = null;
    }

    activeCleanup = cleanup;
    overlay.addEventListener('mousemove', onMouseMove);
    overlay.addEventListener('click', onClick, true);
    overlay.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown, true);
    renderLoupe();
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'CHAMELEON_START_PICKER' && message.screenshotUrl) {
      (async () => {
        try {
          await launchPicker(message.screenshotUrl);
          sendResponse({ ok: true });
        } catch (err) {
          sendResponse({ ok: false, error: err.message });
        }
      })();
      return true;
    }
    return false;
  });
})();
