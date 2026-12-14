# Gemini Sidebar Styler (GeminiPeek)

A lightweight Manifest V3 Chrome extension for customizing conversation items, Gems, and navigation links in the `gemini.google.com` sidebar.

## Features

- **Custom background colors** – 24 dark-theme-friendly presets, custom color picker, and adjustable opacity.
- **Custom emoji prefix** – 48 built-in quick emojis plus a free-text emoji input displayed directly before conversation titles.
- **Instant live preview & auto-save** – Every change updates the sidebar immediately and persists across reloads via `chrome.storage.local`.
- **Clean sidebar integration** – Inline Google Material `palette` icon placed next to Gemini's three-dot (`⋮`) menu, hover title ellipsis, suppressed sidebar tooltips, and a clear border highlight on the active chat.
- **Zero dependencies** – Pure vanilla HTML, CSS, and JavaScript with no build step.

## Installation (Chrome / Edge / Brave)

1. Clone or download this repository.
2. Open `chrome://extensions` in your browser.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select this project folder.
5. Open `https://gemini.google.com` and hover any sidebar item to click the palette icon.

## Usage

- Hover over any conversation or item in the Gemini sidebar and click the **palette** icon to open the floating editor.
- Pick a preset color, adjust opacity or choose a custom color, and select or type an emoji — changes apply and save automatically.
- Click **Alaphelyzet** to clear all custom styling from the item.

## Project Structure

```text
.
├── manifest.json
├── content.js
├── popover.js
├── styles.css
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── .gitignore
└── README.md
```
