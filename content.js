(() => {
  const STORAGE_KEY = 'gsc_styles';
  const SIDENAV_SELECTOR = 'bard-sidenav, side-navigation-content, nav';
  const ITEM_SELECTOR = [
    '[data-test-id="conversation"]',
    'a[href*="/app/"]',
    'a[href*="/gem/"]',
    'conversations-list a',
    'conversations-list button',
    'mat-nav-list a',
    'mat-nav-list button'
  ].join(', ');
  const TITLE_SELECTOR = '.conversation-title, [data-test-id="conversation-title"], .gds-label-l';
  const IGNORED_BUTTON_SELECTOR = '[data-test-id="actions-menu-button"], .gsc-edit-btn';
  const PALETTE_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 32.5-156t88-127Q256-817 330-848.5T488-880q80 0 151 27.5t124.5 76q53.5 48.5 85 115T880-518q0 115-70 176.5T640-280h-74q-9 0-12.5 5t-3.5 11q0 12 15 34.5t15 51.5q0 50-27.5 74T480-80Zm0-400Zm-220 40q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120-160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm200 0q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17Zm120 160q26 0 43-17t17-43q0-26-17-43t-43-17q-26 0-43 17t-17 43q0 26 17 43t43 17ZM480-160q9 0 14.5-5t5.5-13q0-14-15-33t-15-57q0-42 29-67t71-25h70q66 0 113-38.5T800-518q0-121-92.5-201.5T488-800q-136 0-232 93t-96 227q0 133 93.5 226.5T480-160Z"/></svg>';

  let stylesMap = {};
  let isApplying = false;
  let scanTimer = null;
  let saveTimer = null;

  function loadStyles() {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (result) => {
        stylesMap = (result && result[STORAGE_KEY]) || {};
        resolve(stylesMap);
      });
    });
  }

  function saveStyles(debounceMs = 0) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (debounceMs > 0) {
      saveTimer = setTimeout(() => {
        saveTimer = null;
        chrome.storage.local.set({ [STORAGE_KEY]: stylesMap });
      }, debounceMs);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: stylesMap }, resolve);
    });
  }

  function isOwnNode(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }
    return Boolean(
      node.classList.contains('gsc-emoji') ||
      node.classList.contains('gsc-edit-btn') ||
      node.classList.contains('gsc-popover') ||
      node.closest('.gsc-edit-btn') ||
      node.closest('.gsc-popover')
    );
  }

  function isIconSpan(span) {
    if (
      span.classList.contains('gsc-emoji') ||
      span.classList.contains('mat-icon') ||
      span.classList.contains('google-symbols') ||
      span.classList.contains('material-icons') ||
      span.classList.contains('mdc-button__ripple') ||
      span.classList.contains('mat-mdc-button-persistent-ripple') ||
      span.classList.contains('mat-mdc-focus-indicator') ||
      span.classList.contains('mat-mdc-button-touch-target')
    ) {
      return true;
    }
    return span.getAttribute('aria-hidden') === 'true';
  }

  function findTextContainer(item) {
    const preferred = item.querySelector(TITLE_SELECTOR);
    if (preferred && preferred.textContent.trim()) {
      return preferred;
    }

    const spans = item.querySelectorAll('span');
    for (const span of spans) {
      if (isIconSpan(span) || span.closest('.gsc-edit-btn')) {
        continue;
      }
      if (!span.querySelector(':scope > :not(.gsc-emoji)') && span.textContent.trim()) {
        return span;
      }
    }

    for (const span of spans) {
      if (isIconSpan(span) || span.closest('.gsc-edit-btn')) {
        continue;
      }
      if (span.textContent.trim()) {
        return span;
      }
    }

    return item;
  }

  function getCleanText(item) {
    const clone = item.cloneNode(true);
    clone.querySelectorAll('.gsc-emoji, .gsc-edit-btn, mat-icon, .google-symbols, .material-icons').forEach((n) => n.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }

  function getItemKey(item) {
    const hrefAttr = item.getAttribute('href') || (item.querySelector('a[href]') && item.querySelector('a[href]').getAttribute('href'));
    if (hrefAttr && hrefAttr !== '#' && hrefAttr !== '/') {
      try {
        const url = new URL(hrefAttr, window.location.origin);
        const path = url.pathname.replace(/\/+$/, '');
        if (path && path !== '/') {
          return path;
        }
      } catch (_) {}
    }

    const cleanText = getCleanText(item);
    const label = cleanText || (item.getAttribute('aria-label') || '').trim();
    if (!label) {
      return '';
    }
    return `label:${label.toLowerCase().replace(/\s+/g, ' ')}`;
  }

  function applyStyleToItem(item, key) {
    const style = key ? stylesMap[key] : null;
    const hasBg = Boolean(style && style.bg);
    const emoji = (style && style.emoji) || '';

    if (hasBg) {
      if (!item.classList.contains('gsc-styled')) {
        item.classList.add('gsc-styled');
      }
      if (item.style.getPropertyValue('--gsc-bg') !== style.bg) {
        item.style.setProperty('--gsc-bg', style.bg);
      }
    } else {
      if (item.classList.contains('gsc-styled')) {
        item.classList.remove('gsc-styled');
      }
      if (item.style.getPropertyValue('--gsc-bg')) {
        item.style.removeProperty('--gsc-bg');
      }
    }

    const existingEmoji = item.querySelector(':scope .gsc-emoji');
    if (emoji) {
      const textEl = findTextContainer(item);
      if (existingEmoji) {
        if (existingEmoji.textContent !== emoji) {
          existingEmoji.textContent = emoji;
        }
        if (textEl && existingEmoji.parentNode !== textEl) {
          textEl.prepend(existingEmoji);
        }
      } else {
        const emojiEl = document.createElement('span');
        emojiEl.className = 'gsc-emoji';
        emojiEl.setAttribute('aria-hidden', 'true');
        emojiEl.textContent = emoji;
        (textEl || item).prepend(emojiEl);
      }
    } else if (existingEmoji) {
      existingEmoji.remove();
    }
  }

  function ensureEditButton(item) {
    if (!item.classList.contains('gsc-item')) {
      item.classList.add('gsc-item');
    }

    const textEl = findTextContainer(item);
    if (textEl && textEl !== item && !textEl.classList.contains('gsc-title')) {
      textEl.classList.add('gsc-title');
    }

    let btn = item.querySelector(':scope > .gsc-edit-btn');
    if (btn) {
      return;
    }

    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gsc-edit-btn';
    btn.innerHTML = PALETTE_ICON_SVG;
    btn.title = 'Stílus szerkesztése';
    btn.setAttribute('aria-label', 'Stílus szerkesztése');

    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const key = getItemKey(item);
      if (!key) {
        return;
      }

      window.GeminiPeekPopover.open({
        anchorEl: btn,
        currentStyle: stylesMap[key] || null,
        onChange: ({ bg, emoji }, debounceMs = 0) => {
          if (!bg && !emoji) {
            delete stylesMap[key];
          } else {
            stylesMap[key] = { bg, emoji };
          }
          isApplying = true;
          try {
            applyStyleToItem(item, key);
          } finally {
            isApplying = false;
          }
          saveStyles(debounceMs);
        },
        onReset: () => {
          delete stylesMap[key];
          isApplying = true;
          try {
            applyStyleToItem(item, key);
          } finally {
            isApplying = false;
          }
          saveStyles(0);
        }
      });
    });

    item.appendChild(btn);
  }

  function collectSidebarItems() {
    const containers = document.querySelectorAll(SIDENAV_SELECTOR);
    const items = new Set();

    for (const container of containers) {
      const candidates = container.querySelectorAll(ITEM_SELECTOR);
      for (const el of candidates) {
        if (isOwnNode(el) || el.matches(IGNORED_BUTTON_SELECTOR)) {
          continue;
        }
        const parentMatch = el.parentElement && el.parentElement.closest(ITEM_SELECTOR);
        if (parentMatch && container.contains(parentMatch)) {
          continue;
        }
        items.add(el);
      }
    }

    return Array.from(items);
  }

  function scanSidebar() {
    if (isApplying) {
      return;
    }
    isApplying = true;
    try {
      const items = collectSidebarItems();
      for (const item of items) {
        const key = getItemKey(item);
        if (!key) {
          continue;
        }
        item.dataset.gscKey = key;
        ensureEditButton(item);
        applyStyleToItem(item, key);
      }
    } finally {
      isApplying = false;
    }
  }

  function scheduleScan() {
    if (scanTimer) {
      clearTimeout(scanTimer);
    }
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scanSidebar();
    }, 120);
  }

  function isExternalMutation(mutations) {
    for (const m of mutations) {
      if (isOwnNode(m.target)) {
        continue;
      }
      if (m.type === 'childList') {
        const hasExternalAdded = Array.from(m.addedNodes).some((n) => !isOwnNode(n));
        const hasExternalRemoved = Array.from(m.removedNodes).some((n) => !isOwnNode(n));
        if (hasExternalAdded || hasExternalRemoved) {
          return true;
        }
      } else if (m.type === 'characterData') {
        const parent = m.target.parentElement;
        if (!isOwnNode(parent)) {
          return true;
        }
      } else if (m.type === 'attributes' && m.attributeName === 'href') {
        return true;
      }
    }
    return false;
  }

  async function init() {
    await loadStyles();
    scanSidebar();

    const observer = new MutationObserver((mutations) => {
      if (isApplying || !isExternalMutation(mutations)) {
        return;
      }
      scheduleScan();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['href']
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes[STORAGE_KEY]) {
        stylesMap = changes[STORAGE_KEY].newValue || {};
        scheduleScan();
      }
    });

    window.addEventListener('popstate', scheduleScan);
  }

  init();
})();
