(() => {
  const PRESET_COLORS = [
    '#dc2626', '#991b1b', '#e11d48', '#f43f5e',
    '#ea580c', '#c2410c', '#ca8a04', '#65a30d',
    '#16a34a', '#15803d', '#0d9488', '#0891b2',
    '#0284c7', '#2563eb', '#1d4ed8', '#1e3a8a',
    '#4f46e5', '#7c3aed', '#9333ea', '#c026d3',
    '#db2777', '#78350f', '#57534e', '#475569'
  ];

  const QUICK_EMOJIS = [
    '⭐', '🔥', '💻', '📌', '🎮', '🔧', '📚', '✅',
    '🚀', '💡', '🧠', '🎯', '🛠️', '⚡', '🎨', '🎵',
    '📁', '📝', '💬', '🔍', '❤️', '🧡', '💛', '💚',
    '💙', '💜', '🖤', '🤍', '🔴', '🟠', '🟡', '🟢',
    '🔵', '🟣', '⚠️', '❓', '❗', '🏁', '🏆', '🎁',
    '🛒', '🍔', '🚗', '🏠', '🌍', '📅', '🔒', '🤖'
  ];
  const DEFAULT_ALPHA = 0.45;

  let popoverEl = null;
  let cleanupListeners = null;

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function parseBg(bg) {
    if (!bg) {
      return { hex: null, alpha: DEFAULT_ALPHA };
    }
    const rgbaMatch = bg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (rgbaMatch) {
      const hex = rgbToHex(Number(rgbaMatch[1]), Number(rgbaMatch[2]), Number(rgbaMatch[3]));
      const alpha = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
      return { hex, alpha };
    }
    if (/^#[0-9a-f]{6}$/i.test(bg)) {
      return { hex: bg.toLowerCase(), alpha: 1 };
    }
    return { hex: null, alpha: DEFAULT_ALPHA };
  }

  function positionPopover(el, anchorEl) {
    const margin = 10;
    const rect = anchorEl.getBoundingClientRect();
    const sidenav = anchorEl.closest('bard-sidenav, side-navigation-content, nav');
    const anchorRight = sidenav ? sidenav.getBoundingClientRect().right : rect.right;
    const popRect = el.getBoundingClientRect();

    let left = anchorRight + 4;
    if (left + popRect.width > window.innerWidth - margin) {
      left = rect.left - popRect.width - 8;
    }
    if (left < margin) {
      left = Math.max(margin, window.innerWidth - popRect.width - margin);
    }

    let top = rect.top;
    if (top + popRect.height > window.innerHeight - margin) {
      top = window.innerHeight - popRect.height - margin;
    }
    if (top < margin) {
      top = margin;
    }

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  function close() {
    if (cleanupListeners) {
      cleanupListeners();
      cleanupListeners = null;
    }
    if (popoverEl) {
      popoverEl.remove();
      popoverEl = null;
    }
  }

  function open({ anchorEl, currentStyle, onChange, onReset }) {
    close();

    const parsed = parseBg(currentStyle && currentStyle.bg);
    let selectedHex = parsed.hex;
    let selectedAlpha = parsed.alpha;
    let selectedEmoji = (currentStyle && currentStyle.emoji) || '';

    function emitChange(debounceMs = 0) {
      const bg = selectedHex ? hexToRgba(selectedHex, Number(selectedAlpha.toFixed(2))) : '';
      onChange({ bg, emoji: selectedEmoji }, debounceMs);
    }

    const el = document.createElement('div');
    el.className = 'gsc-popover';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'GeminiPeek Stílusszerkesztő');

    const header = document.createElement('div');
    header.className = 'gsc-popover-header';

    const title = document.createElement('span');
    title.className = 'gsc-popover-title';
    title.textContent = 'GeminiPeek';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'gsc-popover-close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Bezárás');
    closeBtn.addEventListener('click', close);

    header.append(title, closeBtn);
    el.appendChild(header);

    const colorSection = document.createElement('div');
    colorSection.className = 'gsc-section';

    const colorLabel = document.createElement('div');
    colorLabel.className = 'gsc-label';
    colorLabel.textContent = 'Háttérszín';
    colorSection.appendChild(colorLabel);

    const swatchesEl = document.createElement('div');
    swatchesEl.className = 'gsc-swatches';

    const swatchButtons = [];

    const noneSwatch = document.createElement('button');
    noneSwatch.type = 'button';
    noneSwatch.className = 'gsc-swatch gsc-swatch-none';
    noneSwatch.title = 'Nincs szín';
    noneSwatch.dataset.color = '';
    swatchesEl.appendChild(noneSwatch);
    swatchButtons.push(noneSwatch);

    for (const hex of PRESET_COLORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gsc-swatch';
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.dataset.color = hex;
      swatchesEl.appendChild(btn);
      swatchButtons.push(btn);
    }

    const colorRow = document.createElement('div');
    colorRow.className = 'gsc-color-row';

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'gsc-color-input';
    colorInput.value = selectedHex || PRESET_COLORS[0];

    const alphaRange = document.createElement('input');
    alphaRange.type = 'range';
    alphaRange.className = 'gsc-alpha-range';
    alphaRange.min = '15';
    alphaRange.max = '100';
    alphaRange.value = String(Math.round(selectedAlpha * 100));

    const alphaValue = document.createElement('span');
    alphaValue.className = 'gsc-alpha-value';
    alphaValue.textContent = `${alphaRange.value}%`;

    function syncColorUI() {
      for (const btn of swatchButtons) {
        const isMatch = (selectedHex || '') === btn.dataset.color;
        btn.classList.toggle('gsc-active', isMatch);
      }
      if (selectedHex) {
        colorInput.value = selectedHex;
      }
      alphaValue.textContent = `${Math.round(selectedAlpha * 100)}%`;
    }

    for (const btn of swatchButtons) {
      btn.addEventListener('click', () => {
        selectedHex = btn.dataset.color || null;
        syncColorUI();
        emitChange(0);
      });
    }

    colorInput.addEventListener('input', () => {
      selectedHex = colorInput.value.toLowerCase();
      syncColorUI();
      emitChange(80);
    });

    alphaRange.addEventListener('input', () => {
      selectedAlpha = Number(alphaRange.value) / 100;
      if (!selectedHex) {
        selectedHex = colorInput.value.toLowerCase();
      }
      syncColorUI();
      emitChange(80);
    });

    syncColorUI();
    colorRow.append(colorInput, alphaRange, alphaValue);
    colorSection.append(swatchesEl, colorRow);
    el.appendChild(colorSection);

    const emojiSection = document.createElement('div');
    emojiSection.className = 'gsc-section';

    const emojiLabel = document.createElement('div');
    emojiLabel.className = 'gsc-label';
    emojiLabel.textContent = 'Emoji';
    emojiSection.appendChild(emojiLabel);

    const emojiRow = document.createElement('div');
    emojiRow.className = 'gsc-emoji-row';

    const emojiButtons = [];
    for (const emoji of QUICK_EMOJIS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gsc-emoji-btn';
      btn.textContent = emoji;
      btn.dataset.emoji = emoji;
      emojiRow.appendChild(btn);
      emojiButtons.push(btn);
    }

    const emojiInput = document.createElement('input');
    emojiInput.type = 'text';
    emojiInput.className = 'gsc-emoji-input';
    emojiInput.placeholder = 'Egyedi emoji...';
    emojiInput.maxLength = 12;
    emojiInput.value = selectedEmoji;

    function syncEmojiUI() {
      for (const btn of emojiButtons) {
        btn.classList.toggle('gsc-active', selectedEmoji === btn.dataset.emoji);
      }
    }

    for (const btn of emojiButtons) {
      btn.addEventListener('click', () => {
        selectedEmoji = selectedEmoji === btn.dataset.emoji ? '' : btn.dataset.emoji;
        emojiInput.value = selectedEmoji;
        syncEmojiUI();
        emitChange(0);
      });
    }

    emojiInput.addEventListener('input', () => {
      selectedEmoji = emojiInput.value.trim();
      syncEmojiUI();
      emitChange(0);
    });

    syncEmojiUI();
    emojiSection.append(emojiRow, emojiInput);
    el.appendChild(emojiSection);

    const actions = document.createElement('div');
    actions.className = 'gsc-actions';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'gsc-btn gsc-btn-reset';
    resetBtn.textContent = 'Alaphelyzet';
    resetBtn.addEventListener('click', () => {
      onReset();
      close();
    });

    actions.appendChild(resetBtn);
    el.appendChild(actions);

    el.addEventListener('click', (e) => e.stopPropagation());
    el.addEventListener('mousedown', (e) => e.stopPropagation());

    document.body.appendChild(el);
    popoverEl = el;
    positionPopover(el, anchorEl);

    const handleOutsideClick = (e) => {
      if (popoverEl && !popoverEl.contains(e.target) && !anchorEl.contains(e.target)) {
        close();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        close();
      }
    };

    const handleReposition = () => {
      if (popoverEl && document.contains(anchorEl)) {
        positionPopover(popoverEl, anchorEl);
      } else {
        close();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleReposition);

    cleanupListeners = () => {
      document.removeEventListener('mousedown', handleOutsideClick, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleReposition);
    };
  }

  window.GeminiPeekPopover = {
    open,
    close,
    isOpen: () => Boolean(popoverEl)
  };
})();
