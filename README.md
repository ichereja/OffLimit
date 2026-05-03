# OffLimit

A Chrome extension that makes distracting sites off limits to yourself. When you
try to visit a blocked site, you land on a custom page reminding you why you
set the limit.

## Features

- One-click "Block this site" button — adds the site you're currently on.
- Manual entry — type any domain to block.
- Smart matching — adding `facebook.com` automatically blocks all subdomains
  (`m.facebook.com`, `www.facebook.com`) and country variants
  (`facebook.de`, `facebook.fr`, `facebook.co.uk`, etc.).
- Customizable blocked page — set your own title and message from the popup.
- Works on PWAs — service-worker-cached apps like X/Twitter and Perplexity
  can't slip through.
- 100% local — your block list and settings never leave your browser.

## Install

The published version will be available on the Chrome Web Store.

To install from source:

1. Clone or download this repo.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select this folder.

## How it works

The extension uses Chrome's `declarativeNetRequest` API for fast, network-level
redirects, with `chrome.webNavigation.onBeforeNavigate` as a fallback for
sites served from a service worker cache. Nothing is sent to any server — see
[PRIVACY.md](PRIVACY.md).

## Project layout

- `manifest.json` — extension manifest (MV3)
- `background.js` — service worker that manages blocking rules
- `popup.html` / `popup.css` / `popup.js` — toolbar popup UI
- `blocked.html` / `blocked.css` / `blocked.js` — the custom blocked page
- `icons/` — extension icons (16 / 48 / 128)
- `fonts/` — bundled Inter font files
- `make_icons.py` — regenerates icons and the promo tile
- `promo-440x280.png` — Chrome Web Store promo tile

## Credits

Uses the [Inter](https://rsms.me/inter/) typeface by Rasmus Andersson, licensed
under the SIL Open Font License 1.1.

## License

Code is released under the MIT License — see [LICENSE](LICENSE).
