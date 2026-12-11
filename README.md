# Foresight Concept — Year-End Campaign Landing Page

**🔗 Live demo:** https://manyashri1901.github.io/potential-octo-engine/
A festive, glassmorphism landing page for **Foresight Concept**, a fictional Google Workspace automation product.
The campaign — *"Wrap up 2026 — automate your year-end Google Workspace tasks."* — speaks to school IT admins and
small-business teams who need to archive files, remove access for leavers, audit sharing and send year-end reports
before the holidays.

Built with plain **HTML, CSS and vanilla JavaScript**. No frameworks, no build step, no dependencies.

> This is a portfolio concept. The product, offer and testimonials are not real.

---

## Features

- **Sticky glass navbar** with Checklist / Offer / FAQ links, a CTA, and a hamburger menu on mobile (closes on link click and <kbd>Esc</kbd>).
- **Hero** with a staggered entrance and a glass "dashboard preview" card showing three mock automation runs with status chips.
- **Live countdown** to 1 January 2027, 00:00 in the visitor's local time. After midnight it shows *"Happy New Year 🎉 — the offer has ended."*
- **Interactive checklist** of five year-end tasks with a progress bar ("3 of 5 done"). Progress is saved in `localStorage` and can be reset.
- **Before vs after** comparison with animated bars and count-up totals (29 h manual → 2.75 h automated).
- **Holiday offer banner** — "Holiday plan — 2 months free (concept offer)". The CTA explains that it's a demo instead of linking nowhere.
- **Sample testimonials**, clearly labelled as illustrative.
- **Accessible FAQ accordion** (buttons with `aria-expanded` and `aria-controls`).
- **Festive / Standard theme switch** — Standard removes the snow and seasonal glows, showing that campaign skins can be switched off after the season. The choice is remembered.

## Colour palette

| Name      | Hex       | Used for |
|-----------|-----------|----------|
| Night     | `#191C20` | Page background |
| Holly     | `#184F61` | Large blurred background glows, section tints, glass fallback |
| Christmas | `#96291C` | Primary buttons, offer banner, one warm glow |
| Wish      | `#5B8498` | Icons, progress bars, accents (never small body text) |
| Reindeer  | `#B7A596` | Secondary text on the page background, labels, card borders |
| Main text | `#F4F1EC` | Headings and body text |

Glass cards use `rgba(255,255,255,0.06)`, a 1px `rgba(183,165,150,0.25)` border, a 20px radius and
`backdrop-filter: blur(16px)` (with the `-webkit-` prefix). Browsers without `backdrop-filter` get a solid
Holly fallback at 90% opacity via `@supports not (...)`.

Typeface: **Outfit** from Google Fonts, falling back to the system UI font stack.

## Animations

| Animation | How it works |
|-----------|--------------|
| Snowfall | Canvas, at most 60 flakes (fewer on small screens), slow drift and sway, low opacity. Paused when the tab is hidden. |
| Background glows | Three blurred blobs drift and pulse on 22–30 s alternating loops. |
| Hero entrance | Staggered fade-up of eyebrow, headline, text, buttons and card. |
| Dashboard card | Gentle CSS float plus a mouse-following 3D tilt (fine pointer, ≥ 961 px only). Tilt and float sit on separate wrappers so their transforms never clash. |
| Scroll reveal | `IntersectionObserver` adds a class; grouped items get staggered delays. |
| Countdown | Each digit lives in its own clipped slot and slides up when it changes. |
| Checklist | SVG checkmark draws in via `stroke-dashoffset`; progress bar fills smoothly; a confetti burst in palette colours (Web Animations API) when all five are done. |
| Before vs after | Bars grow and numbers count up the first time the section scrolls into view. |
| Buttons | Soft glow and lift on hover, press-in on click. |

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `section`, `footer`), one `h1`, logical heading order, and a skip link.
- Everything works with the keyboard; all controls are real `<button>` or `<a>` elements with visible `:focus-visible` outlines.
- Checklist cards use `aria-pressed`; the progress bar uses `role="progressbar"` with `aria-valuenow` / `aria-valuetext`, and its label is announced through `aria-live="polite"`.
- The theme switch is a `role="switch"` button with `aria-checked`.
- The countdown digits are hidden from screen readers; a text summary updates once a minute instead of every second.
- Decorative images use empty `alt` and decorative layers use `aria-hidden="true"`.
- **Contrast (WCAG AA):** main text is 15:1 on Night and 7:1 on Christmas red. Reindeer is 7.2:1 on Night, but drops to about 4.2:1 on glass over the Holly glow, so text *inside* glass cards uses a slightly lifted Reindeer tint (`#CDBFB2`, ≥ 5.1:1 even on the solid fallback). Wish is reserved for icons and bars (non-text, ≥ 3:1).
- **Reduced motion:** with `prefers-reduced-motion: reduce`, snow, glow drift, float, tilt and confetti are off; reveals, bars and counters jump straight to their final state. The page reacts if the setting changes while open.
- Content stays visible without JavaScript (hidden-until-revealed styles only apply when a `js` class is present).

## Project structure

```
festive-landing-page/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── assets/          # SVG logo, favicon and icons
└── README.md
```

## How to run

Double-click `index.html`. That's it — it works straight from the file system.

Optional: serve it locally to mimic hosting:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

**Previewing countdown states**

- `index.html?preview=newyear` — shows the "Happy New Year" end state.
- `index.html?preview=final10` — starts a 10-second countdown so you can watch it switch over.

## Deploy on GitHub Pages

1. Create a new repository and push the contents of this folder to the `main` branch (with `index.html` at the root).
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/<repository-name>/`.

All paths are relative, so no configuration changes are needed.

## Screenshots

| Desktop | Mobile |
|---------|--------|
| _Add screenshot here_ | _Add screenshot here_ |
| _Checklist complete_ | _Standard theme_ |

## What I'd improve next

- Swap the illustrative numbers for a small editable data file (JSON) so campaigns can be re-skinned without touching markup.
- Add a real sign-up form with validation and a success state.
- Offer a light theme that follows `prefers-color-scheme`.
- Self-host the font and subset it for faster first paint and offline use.
- Add automated checks (Playwright + axe) for interactions, contrast and layout to a CI workflow.
- Turn "festive" into a generic seasonal-skin system with more than one campaign.

---

Concept demo by [Your Name] — not an official offer. Colour palette inspired by Marusya Design.
Google Workspace is a trademark of Google LLC; this project is not affiliated with Google.
