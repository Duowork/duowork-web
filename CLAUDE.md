# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

The Duowork marketing website — a static React SPA whose job is to establish
credibility and drive discovery-call bookings. It also hosts Duowork Tools, free
business utilities under `/tools` (see below). Duowork is a Nigerian
software studio building custom platforms, internal tools, and enterprise
integrations.

Pages: **Home** (`/`), **Work** (`/work`), **About** (`/about`), **Blog**
(`/blog`). Contact is a section on Home (`/#contact`), not a page.

## Commands

```bash
npm run dev      # Vite dev server
npm run build    # tsc -b && vite build
npm run lint     # eslint (must pass clean — CI-equivalent gate)
npm test         # vitest: tool calculations, PDFs and user journeys
npm run preview  # serve the production build
npm run deploy   # build, then publish dist/ to gh-pages (writes CNAME and .nojekyll)
```

Run `npm run lint` and `npm run build` before considering a change done. Two
lint rules bite regularly here: `react-refresh/only-export-components` (a
component file must export only components — put constants and types in
`src/lib/` instead) and `react-hooks/set-state-in-effect` (don't call setState
synchronously in an effect body; do it in the event handler instead).

## Stack

React 19 · TypeScript · Vite 8 · React Router 7 · Tailwind CSS v4 ·
react-hook-form · Fetchfully (HTTP client). Deployed to GitHub Pages.

The custom domain, `duowork.tech`, is written on every publish by gh-pages'
`--cname` flag, in both `npm run deploy` and `.github/workflows/deploy.yml`.
Each publish replaces the whole `gh-pages` branch, so without the flag a build
that lacked `public/CNAME` would silently drop the domain. If the domain ever
changes, update all three places.

## The design handoff is the source of truth

`design_handoff_duowork-2.0_website/` holds the 2.0 design bundle:

| File | What it is |
|---|---|
| `README.md` | The spec — tokens, per-screen breakdown, all copy, accessibility requirements, known gaps |
| `Duowork Website.dc.html` | The prototype. A visual reference, **not** code to port |
| `support.js` | Prototype runtime. Never port this |
| `logo/*.svg` | Brand marks (already copied into `public/`) |

The handoff is **high fidelity**: every hex value, font size, spacing clamp,
radius, and easing curve in it is the intended value. Before changing anything
visual, check the spec — and if a value genuinely needs to change, change it
there first, then here.

The prototype uses a single-file component runtime with inline styles. Do not
reproduce that architecture. Two places where the spec's README and the
prototype HTML disagree on copy, the prototype wins (it is the artifact that was
actually reviewed): the Services h2 is "Three ways we help your business run
better." and the Why-us h2 is "A technical partner, not just a vendor."

The folder is gitignored — treat it as a local reference, and don't assume a
fresh clone has it.

## Layout of the code

```
src/
  data/          All site copy and content. Change copy HERE, not in JSX.
    site.ts      Nav links, footer columns, socials, contact details
    cases.ts     The five case studies
    home.ts      Home section content + contact form select options
    about.ts     Story, mission, vision, values
    legal.ts     Privacy Policy and Terms
    tools.ts     Duowork Tools registry, copy and page metadata
    blog.ts      Filters, featured post, post list
  components/    Shared UI used across pages
  hooks/         useReveal (one shared IntersectionObserver)
  lib/           icon-paths.ts, motion.ts, api-client.ts
  pages/
    Home.tsx     Composes home/* sections in argument order
    home/        Hero, Problems, Services, Process, WhyUs, Industries,
                 SelectedWork, Marquee, Testimonials, ContactSection, ContactForm
    Work.tsx  About.tsx  Blog.tsx  NotFound.tsx
    blog/        Newsletter
```

Content lives in `src/data/`. If you find yourself typing marketing copy into a
`.tsx` file, it belongs in a data module instead.

`src/data/*.json` (portfolio, services, process, tools, authors) are leftovers
from the 1.0 site. `portfolio.json` still describes the real client projects and
is worth keeping as a reference; none of it is imported by the 2.0 pages.

## Styling rules

Tailwind v4, configured CSS-first in `src/index.css` — there is no
`tailwind.config.js`. Design tokens are `@theme` custom properties.

Use the semantic token classes, not raw hex:

- `bg-carbon` / `text-carbon` — `#222222`
- `bg-volt` / `text-volt` — `#9EFF51`, the only accent
- `bg-volt-tint` (15%) for eyebrow pills, `bg-volt-card` (20%) for card circles
- `text-ink-80` / `text-ink-60` / `text-ink-30` — copy on white
- `text-paper-70` / `text-paper-60` / `border-paper-40` — copy on carbon
- `border-hairline` (8%) / `border-hairline-strong` (10%) / `border-hairline-dark`
- `shadow-mock` / `shadow-card` / `shadow-nav` / `shadow-sheet`
- `ease-standard` / `ease-out-soft` / `ease-sheet`

Hard constraints from the design:

- **Two background colours per page, maximum**: white and carbon. The only
  gradients are on the contact section: the animated volt wash (`.dw-wash`) and
  the scrim over its background photo (`.dw-contact-photo`). That scrim is what
  keeps the heading legible — the wash animates in and cannot be relied on.
- Every `auto-fit` grid must wrap its minimum in `min(Npx, 100%)`, i.e.
  `grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))]`. Without the
  `min()` wrapper, tracks overflow on narrow viewports.
- Headings use `font-title` (IBM Plex Sans); body and UI use `font-body`
  (Poppins), which is the default.
- Interactive targets are at least 44px.

Component classes that don't express well as utilities live in the
`@layer components` block of `index.css`: `.dw-hatch` (placeholder pattern),
`.dw-wash`, `.dw-field` (form controls), `.dw-marquee-item`, `.dw-reveal`.

## Motion

- Below the fold: wrap in `<Reveal delay={n}>`. It shares one
  IntersectionObserver across the page (`src/hooks/useReveal.ts`).
- Above the fold: `rise(delay)` / `riseSlow(delay)` from `src/lib/motion.ts`.
- For motion CSS cannot reach — the hero's looping video — use
  `usePrefersReducedMotion()` (`src/hooks/usePrefersReducedMotion.ts`) and hold
  the element still. The CSS block alone will not stop a `<video>`.
- The `prefers-reduced-motion` block at the bottom of `index.css` collapses all
  animation and forces reveals to full opacity. **Do not remove it**, and don't
  add animation that escapes it.
- Scroll listeners must be throttled to one measurement per frame — see
  `pages/home/Process.tsx`, the only remaining scroll-driven effect.

## Accessibility requirements that must not regress

The case-study bottom sheet (`components/CaseSheet.tsx`) is the sensitive one:

- Escape closes it
- Focus moves to the close button on open (chevron on phones, X on md and up)
- Closing plays the entrance in reverse before unmounting — same 320ms
  ease-sheet curve, never a snap
- Focus returns to the opening card on close — coordinated by `CaseGrid`, since
  neither card nor sheet can do it alone
- `role="dialog"`, `aria-modal="true"`, `aria-label`
- Tab is trapped inside the sheet
- The downward chevron (phones) or X button (tablet and up) is the close
  affordance — the chevron reads as "push this back down"

Form controls remove the default outline, so the **volt focus border on
`.dw-field` is the only focus indicator**. Never remove both.

## Duowork Tools

Ten small utilities under `/tools`, built in phases on `duo-2.0-features`.
**`DUOWORK-TOOLS.md` is the tracker and the brief: read its status section before
working on a tool, and update it whenever a phase or tool changes state.** Don't
merge this work to `main` without Romeo's say-so; launch is on hold (see below). The file is
gitignored, so treat it as a local reference and don't assume a fresh clone has it.

Everything runs in the browser; no tool sends what's typed to a server. `src/data/tools.ts` is the registry. A tool is linked from the
directory only once its `live` flag is true and its route exists in `App.tsx`.

- **Logic is separate from UI.** `src/lib/tools/` holds pure calculation and
  view-building code with tests beside it. Money is integer minor units, with
  BigInt for multiplication. Never do money arithmetic with floats.
- **Icons are Phosphor** (`@phosphor-icons/react`) in tools code. The rest of the
  site still uses `components/Icon`.
- **The work area is carbon** (`components/tools/Workbench.tsx`), which is why
  tool forms can use `.dw-field` as is. Keep form panels off grey: the two
  background rule applies here too.
- **Preview and PDF share one view model.** `DocumentPaper` and `DocumentPdf`
  (likewise `ReceiptPaper` and `ReceiptPdf`) both render the output of
  `buildDocumentView`. A layout change has to be made in both.
- **PDF type is IBM Plex Sans, never Poppins.** Poppins has no ₦ glyph, and a PDF
  drops missing glyphs silently. Plex lacks Yoruba's Ṣ and Hausa's hooked letters,
  so `NotoSansNigerian-*.ttf` (a subset of Noto Sans) supplies them per letter.
  `pdf/safe-text.ts` removes anything the fonts can't draw and the page tells the
  visitor; a test checks that list against the font files.
- **Every output is signed, bottom right**, with the Duowork lockup by default or
  the visitor's own logo if they add one under "Brand the printout (optional)".
  Use `PrintoutMark` on screen and in print, and `PdfMark` in PDFs (the footer of
  every page); never `DuoworkLockup` or `PdfLockup` directly. The logo comes from
  `useBrandLogo()`, one session key shared by every tool in the tab, so read it
  once per page and pass it down. The lockup draws from `lib/tools/lockup.ts`,
  outlined so no font is needed; the file is
  `public/duowork-lockup-horizontal-on-light.svg`. The reminder tool has no
  printout, so it keeps Duowork's mark and no field. QR image downloads aren't signed.
- **Number fields group thousands as you type.** Any `TextField` with
  `inputMode="decimal"` does it (2000 becomes 2,000), keeping the cursor in place
  and treating a deleted comma as a deleted digit. Use that for every amount,
  quantity, rate or count; phone numbers stay `type="tel"` and unformatted. The
  logic is `lib/tools/number-input.ts`; don't restore the cursor asynchronously,
  as that races the next keystroke and misplaces digits.
- **react-pdf line height is fragile.** Never set `lineHeight` on a `Page` or a
  `View`. On a page it silently stops `render`-prop text (the page numbers) from
  drawing, and when a Text inherits it without its own `fontSize` it comes out
  several times too tall. Set both on the Text itself: use `pdf/Line.tsx` for
  body text in any PDF. A test reads each page of a long invoice for its footer.
- **Static pages.** `scripts/static-tool-routes.ts` writes a real HTML file for
  every page at build time (Work, About, Blog, each live tool, the legal pages),
  so direct visits return 200 with the page's own title rather than going through
  `404.html`. Main-page titles live in `src/data/page-meta.ts`. **Never give a
  folder in `public/` the same name as a page**: GitHub Pages then redirects the
  page to the folder. That's why screenshots live in `public/images/work`, not
  `public/work`; a test fails on any clash.
- **Tax and payroll figures are never assumed.** Rates are entered by the user.
  Verify any preset against official guidance first, and show its effective date.
  The one preset so far, VAT at 7.5%, is `NIGERIA_VAT` in `data/tool-notes.ts`,
  with its source in the comment above it.
- **Two kinds of work area.** Generators pass `mode` to `Workbench` and get an
  Edit/Preview switch on phones; calculators leave it out and stack instead.
  `ToolActions` takes one `primary` action plus `secondary` ones.
- **Payslip details are never stored**, not even in session storage: its editor
  uses plain `useState`, unlike the other tools' `useDraft`. Keep it that way.
  Wi-Fi passwords in the QR tool are stripped before saving for the same reason.
- **Shared link helpers** (`normaliseUrl`, `whatsappDigits`, `dialNumber`) live
  in `lib/tools/links.ts`, so tools that build links don't load the QR library.
- **QR codes** must stay UTF-8: `lib/tools/qr.ts` overrides the library's
  byte encoding, which would otherwise corrupt ₦. Tests decode every code type
  with `jsqr`. Colour options stay dark on light with a contrast of at least 7:1.

## Privacy and Terms

`/privacy` and `/terms` render `src/data/legal.ts` through `components/LegalPage`.
They describe what the site really does: no cookies or analytics, tool data stays
in the browser, and form data goes through Netlify. **Adding analytics, a live
newsletter, a form or a provider makes them untrue, so update `legal.ts` in the
same change.** The Terms cite their own section numbers, so a test pins those; if
sections move, fix the wording too. The text still needs legal review before
launch (tracked in `DUOWORK-TOOLS.md`).

## Placeholder and illustrative content

The site is not yet carrying real proof, and that is tracked in the data rather
than hidden:

- `ImageSlot` renders the diagonal-hatch placeholder wherever no real asset
  exists. Only two genuine screenshots are wired up (Sable & Grey, AvataMedia).
  **Where no genuine asset exists, remove the slot rather than fill it with
  stock** — credibility rests on the screenshots being real.
- `resultIsIllustrative` / `nameIsIllustrative` / `isDraft` flag invented
  figures, placeholder names, and draft topics. `IllustrativeBadge` renders
  those flags **in development only**.

Because the badges are dev-only, a production build shows the illustrative copy
undisclaimed. **Do not launch until the flagged copy in `src/data/` is replaced
with real, verifiable content.**

## Known gaps

Carried over from the handoff, still open:

1. Newsletter signup is not wired to any provider — it only acknowledges locally
2. No blog post detail pages; cards without an `href` render as plain cards
3. Social links are `#` placeholders (the phone number is now real: +234 704
   295 6599, WhatsApp only — it links to `wa.me`, never `tel:`)
4. No services detail pages
5. Link previews (`og:image`, `twitter:image` in `index.html`) use the square
   app icon, `public/duowork-appicon-512.png`. A wide 1200×630 card would show
   larger on LinkedIn, Facebook and X if one is made later
6. Case-study results and testimonial names are illustrative (see above)
7. Real-device testing not done. Emulated coverage (Chrome DevTools Protocol,
   2026-09-20) is clean: no horizontal overflow or clipped elements on any page
   at 320–1920 portrait or 568–926 landscape, and no non-inline control under
   44px. Real iOS/Android hardware is still untested

The contact form **is** wired — it POSTs to the existing Netlify function
`/.netlify/functions/send-email` via `src/lib/api-client.ts`, with validation,
a pending state, an error state, and a honeypot. The 2.0 field names map onto
that function's existing `name`/`email`/`subject`/`survey`/`message` keys.
