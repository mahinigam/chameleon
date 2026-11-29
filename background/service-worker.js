/**
 * Chameleon — Background Service Worker (MV3)
 * Opens the side panel and activates the one-click on-page color picker.
 */

const MAX_HISTORY = 48;

function isInjectableUrl(url) {
  if (!url) return false;
  if (url.startsWith('https://chromewebstore.google.com') || url.startsWith('https://chrome.google.com/webstore')) {
    return false;
  }
  return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('file://');
}

async function savePickedColor(r, g, b, sourceUrl) {
  const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
  const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  const entry = {
    r: Math.round(r),
    g: Math.round(g),
    b: Math.round(b),
    hex,
    sourceUrl: sourceUrl || '',
    timestamp: Date.now()
  };

  const { colorHistory = [] } = await chrome.storage.local.get('colorHistory');
  const filtered = colorHistory.filter((item) => item.hex !== hex);
  const nextHistory = [entry, ...filtered].slice(0, MAX_HISTORY);

  await chrome.storage.local.set({
    lastColor: entry,
    colorHistory: nextHistory
  });

  try {
    await chrome.action.setBadgeBackgroundColor({ color: hex });
    await chrome.action.setBadgeText({ text: ' ' });
  } catch (err) {
    console.warn('Badge update failed:', err);
  }

  return entry;
}

async function startPagePicker(tab) {
  if (!tab || !tab.id) return { ok: false, reason: 'no-tab' };

  if (!isInjectableUrl(tab.url)) {
    await chrome.storage.session.set({
      pickerNotice: {
        type: 'restricted',
        message: 'Browser system pages block on-page overlays. Use "Screen Eyedropper" below to pick anywhere on your screen!',
        at: Date.now()
      }
    });
    return { ok: false, reason: 'restricted' };
  }

  try {
    await chrome.storage.session.remove('pickerNotice');
    const screenshotUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });

    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ['content/picker.css']
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content/picker.js']
    });

    await chrome.tabs.sendMessage(tab.id, {
      type: 'CHAMELEON_START_PICKER',
      screenshotUrl
    });

    return { ok: true };
  } catch (err) {
    console.error('Failed to start page picker:', err);
    await chrome.storage.session.set({
      pickerNotice: {
        type: 'error',
        message: 'Could not attach on-page loupe here. Use "Screen Eyedropper" below to pick any pixel on screen.',
        at: Date.now()
      }
    });
    return { ok: false, reason: err.message };
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  // Open side panel immediately while user gesture is active
  const openPromise = chrome.sidePanel.open({ windowId: tab.windowId });
  await openPromise;
  // Brief settle so viewport width stabilizes before capturing visible tab
  await new Promise((resolve) => setTimeout(resolve, 160));
  await startPagePicker(tab);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'pick-color') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  await chrome.sidePanel.open({ windowId: tab.windowId });
  await new Promise((resolve) => setTimeout(resolve, 160));
  await startPagePicker(tab);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  if (message.type === 'CHAMELEON_COLOR_PICKED') {
    (async () => {
      try {
        const entry = await savePickedColor(
          message.r,
          message.g,
          message.b,
          message.sourceUrl || sender?.tab?.url || ''
        );
        sendResponse({ ok: true, entry });
      } catch (err) {
        console.error('Failed to save picked color:', err);
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (message.type === 'CHAMELEON_START_FROM_PANEL') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const result = await startPagePicker(tab);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, reason: err.message });
      }
    })();
    return true;
  }

  return false;
});
