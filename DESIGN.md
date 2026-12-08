# AI Car Buying Advisor — Design Document (DESIGN.md)

This document defines the visual design for v1 of the AI Car Buying Advisor, based on [PROPOSAL.md](./PROPOSAL.md) and [PRD.md](./PRD.md). It supersedes the earlier "dark form" look with a **premium, modern automotive-showroom direction** — closer to brand sites like Porsche or Audi — while keeping the site a simple single-page tool, not a marketing site.

**Scope note:** This is a visual/UX redesign only. It does not change core functionality, the form fields, validation rules, the AI prompt/integration, or add any new features (no login, no database, no new pages). See [AGENTS.md](./AGENTS.md) for the rules that remain unchanged.

## 1. Visual Style

- **Overall feel:** Premium, confident, automotive-showroom-at-night. Dark, high-contrast, generously spaced, with crisp hairline dividers instead of heavy borders — the kind of restraint seen on Porsche/Audi digital configurators rather than a typical SaaS form.
- **Avoid:** Stock car photography (copyright risk and inconsistent with a hand-built student project), neon/saturated colors, heavy drop shadows, skeuomorphism, and busy gradients. Motion stays subtle and purposeful (Section 11).
- **Imagery approach:** No photographic car images are used anywhere on the site. All automotive "imagery" is **original, hand-drawn line-art SVG** (single-weight stroke, rounded joins) in the same style as the existing priority icons — a generic, abstract vehicle silhouette, never a likeness of a specific real make/model or brand logo. This avoids copyright/trademark issues entirely while still feeling automotive.
- **Surfaces:** True charcoal page background with graphite panel surfaces one or two steps lighter. Depth comes from subtle elevation (slightly lighter fill + a 1px hairline border that is faintly brighter at the top edge, suggesting a soft studio light from above), not drop shadows.

## 2. Color Palette

Refined toward neutral charcoal/graphite (less blue-tinted than the previous palette) with the blue accent reserved for interactive/selected states and glows.

| Role | Token | Hex |
|---|---|---|
| Page background | `--color-bg` | `#0B0C0F` |
| Graphite surface (header, cards, panels) | `--color-surface` | `#17191D` |
| Graphite surface, raised (inputs, hover) | `--color-surface-raised` | `#1F2126` |
| Graphite surface, sunken (skeletons, track) | `--color-surface-sunken` | `#121317` |
| Accent — signal blue (buttons, links, selected states, focus) | `--color-accent` | `#3B82F6` |
| Accent — hover/active | `--color-accent-hover` | `#2563EB` |
| Accent — soft tint (selected backgrounds, glows, chips) | `--color-accent-soft` | `rgba(59, 130, 246, 0.12)` |
| Primary text (silver-white) | `--color-text` | `#F2F3F5` |
| Secondary text (silver-gray) | `--color-text-secondary` | `#9CA3AF` |
| Muted/disabled text | `--color-text-muted` | `#6B7280` |
| Hairline border | `--color-border` | `#2A2D33` |
| Hairline border, emphasized | `--color-border-strong` | `#3A3E46` |
| Positive signal (pros icon only) | `--color-success` | `#4ADE80` |
| Negative signal (cons icon only) | `--color-danger` | `#F87171` |
| Warning/error banner accent | `--color-warning` | `#F59E0B` (used only for low-opacity border/icon tint) |

Rules (unchanged in spirit from v1, reinforced):
- No gradients built from saturated hues; the only gradients allowed are (a) the hero glow (radial, blue-to-transparent at low opacity) and (b) hairline "light" edges (1px, white-to-transparent at ~8% opacity) used to fake a soft top-light on cards/buttons.
- Green/red remain reserved strictly for small pros/cons icons — never full backgrounds or large text blocks.
- All accent glows stay under ~15% opacity against the charcoal background so the page reads as dark and calm, not glowing/neon.

## 3. Typography

- **Body/UI font:** Inter — used for all form labels, body copy, buttons, card content, and meta text. Fallback stack: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
- **Display font:** Space Grotesk (Google Fonts, open license) — used **only** for the hero H1 and major section headings, to give the page one moment of distinct automotive/tech character without turning the whole UI into a display face. Fallback stack: `'Space Grotesk', 'Inter', sans-serif`.
- **Eyebrow labels:** A small automotive-site convention — short uppercase tags above headings (e.g., "AI-POWERED CAR BUYING") in Inter 600, 12–13px, `letter-spacing: 0.12em`, secondary-gray or accent-blue color. Used sparingly: once in the hero, optionally once above the results section.
- **Hierarchy:**
  - Hero H1: Space Grotesk 700, `clamp(2.25rem, 4vw + 1rem, 3.75rem)` (~36–60px), `letter-spacing: -0.02em`, line-height 1.05.
  - Section headings (e.g., "How It Works", "Your Recommendations"): Space Grotesk 600, ~26–30px.
  - Form legend / card section title ("Tell us what you're looking for"): Inter 700, ~22px (kept as Inter since it's functional UI, not a hero moment).
  - Recommendation card title (make/model/year): Inter 700, ~18–19px.
  - Body text: Inter 400, ~15–16px, line-height 1.6.
  - Secondary/meta text (reliability note, disclaimer, hints): Inter 400, ~13–14px, secondary-gray.
  - Buttons/labels: Inter 600, ~15px, `letter-spacing: 0.01em`.

## 4. Brand & Header

- **Logomark:** A small original geometric mark — three diagonal parallel "speed lines" of decreasing length inside a rounded-square outline, rendered in accent blue on a transparent/graphite chip (~32×32px). It suggests forward motion without resembling any real automotive manufacturer's logo or crest.
- **Wordmark:** "AI Car Buying Advisor" in Inter 700, silver-white, immediately right of the logomark. No tagline needed in the header itself once the hero carries the tagline (Section 5).
- **Header bar:** Sticky (`position: sticky; top: 0`) graphite surface with a 1px bottom hairline border. On scroll, it gains a subtle backdrop blur (`backdrop-filter: blur(10px)`) and a semi-transparent fill (`rgba(11,12,15,0.85)`) so content behind it stays legible without a hard cut.
- **Navigation:** Two lightweight in-page anchor links, right-aligned: **"How It Works"** and **"Get Started"** (both smooth-scroll to existing sections — `#how-it-works` and `#preference-form`). No dropdowns, no icons-only nav, no login/account entry points. On narrow screens (< 640px) the nav links are hidden and only the logo remains in the header, keeping the header a single row with no hamburger menu (avoids adding new interactive chrome/JS complexity).

## 5. Hero Section

A new section between the header and the form, replacing the old bare "logo + tagline" opener.

- **Layout:** Two-column on desktop (≥ 1024px) — left column text, right column illustration. Single column on smaller screens, text first, illustration below at reduced size/opacity.
- **Left column content (top to bottom):**
  1. Eyebrow tag: "AI-POWERED CAR BUYING"
  2. H1: **"Find Your Perfect Drive."**
  3. Subheading (body text, secondary-gray, ~18px, max-width ~46ch): *"Discover personalized car recommendations powered by AI, tailored to your budget, lifestyle, and driving preferences."*
  4. Primary CTA button: **"Get Recommendations"** — same accent-blue button style as the form's submit button, smooth-scrolls to `#preference-form` and focuses the budget field. (This is a convenience shortcut to the existing form, not a new submission path.)
- **Right column visual:** The original line-art vehicle silhouette (Section 1) centered over a soft radial blue glow (`--color-accent` at ~10–12% opacity, large soft radius), with a thin horizontal gradient "ground line" beneath it fading to transparent — evoking a studio floor reflection without any literal photography or textures.
- **Spacing:** Generous vertical padding (~96–128px top/bottom on desktop, ~56–72px on mobile) so the hero reads as a deliberate statement, not cramped above the form.
- **Below the hero:** An optional, lightweight **"How It Works"** strip (`id="how-it-works"`) with three short steps in a row (numbered 01–03, Inter 600 labels + one line of secondary-gray body text each): "Tell us your budget & priorities" → "AI analyzes your needs" → "Get up to 3 tailored recommendations." Purely explanatory/visual — no new inputs or logic.

## 6. Page Layout

- **Flow (single page, unchanged structure):** Header → Hero → How It Works → Form (card) → Results → Chat. The form remains visible and editable after submission, supporting the PRD's "edit and re-submit" flow. The new Chat section (Section 15) only appears once Results have successfully rendered at least once; see Section 14 for the Safety Recalls addition inside each recommendation card.
- **Content width:** Centered column, `max-width: 1200px`, side padding `24px` (`16px` on mobile). Hero text column caps at a narrower `max-width` (~560px) for readability even though the section itself spans full width.
- **Vertical rhythm:** Larger section gaps than v1 — ~80–96px between major sections (Hero / How It Works / Form / Results) on desktop, ~48–56px on mobile — to create the breathing room associated with premium automotive sites.
- **Dividers:** Sections are separated by generous whitespace, not visible rule lines, except the sticky header's bottom hairline.

## 7. Input Form Design

The form keeps its existing fields, order, defaults, and validation rules (PRD Section 5) — only the visual treatment changes.

- **Container:** Graphite surface (`--color-surface`) card, 1px `--color-border`, `16px` corner radius (slightly larger than v1's 12px for a softer, more premium feel), with a faint 1px top highlight edge (white at ~6% opacity) to suggest subtle studio lighting.
- **Section heading inside the card:** "Tell us what you're looking for" (Inter 700, ~22px) + subtitle, unchanged in substance, restyled per Section 3.
- **Budget field (more visually prominent):**
  - A left-aligned "$" glyph sits inside the input as a fixed prefix (purely visual; the input's underlying value/validation is unchanged — still a plain numeric field).
  - Larger, semi-bold numeric styling for the typed value (~20px) so the budget reads as the "headline" input of the form.
  - Bottom-border/focus-ring accent animates from `--color-border` to `--color-accent` on focus (same focus behavior as before, refined visual).
  - A small live preview line beneath the field mirrors the entered amount in formatted form (e.g., typing `30000` shows "≈ $30,000" in secondary-gray). This is a read-only visual echo of the same value already in the input — it introduces no new data, validation, or request behavior.
- **Condition selector:** Keeps the existing pill/segmented-control pattern (New / Used / Either), restyled as a single rounded-pill track with a sliding accent-blue indicator behind the selected label (CSS transform transition), rather than each pill independently recoloring.
- **Vehicle Type selector (now icon cards, matching Priorities):** Converts from plain text pills to the same icon-card pattern used for Priorities, with one new original line-art icon per option:
  - Sedan — low, long silhouette icon
  - SUV — taller boxier silhouette icon
  - Coupe — short, sloped-roof silhouette icon
  - No Preference — a simple "any/all" glyph (e.g., three small dots or an infinity-style loop), not a car shape
  - All icons are small, original, single-weight line art consistent with the existing priority icons — no manufacturer badges or real vehicle likenesses.
- **Priorities control:** Keeps the existing 5 icon cards (Reliability, Performance, Comfort, Fuel Economy, Luxury) and the "choose 1–3" rule. Visual refinement only (Section 11 covers hover/selection animation): unselected cards use `--color-surface-raised` with `--color-border`; selected cards get an accent-blue border plus `--color-accent-soft` fill (not a solid blue fill) so the dark/calm palette is preserved even when several cards are selected at once.
- **Field styling:** Inputs use `--color-surface-raised` background, `--color-border`, off-white text, `--color-accent` focus ring (`box-shadow` glow at low opacity, same mechanism as v1). Labels: Inter 600, small, with secondary-gray helper hints beneath.
- **Submit button:** Right-aligned primary button, accent-blue fill, Inter 600 text, same spinner-on-submit behavior as before (Section 10), slightly larger touch target (min-height 48px) and a subtle hover lift (Section 11).
- **Clear Form button (new):** A subtle secondary button placed directly beside the "Get Recommendations" button in the same action row — to its left on desktop, stacked above it on mobile (both full-width at that breakpoint, same as the submit button's existing responsive behavior). Visually quieter than the primary button so it never competes with it: transparent/`--color-surface-raised` background, 1px `--color-border` outline (brightening to `--color-border-strong` on hover, matching the existing button hover language), secondary-gray text, Inter 600, with a small reset/undo line-art icon to the left of the label (same single-weight icon style as the rest of the form/cards). Same min-height 48px touch target and hover-lift/press-scale micro-interactions as the other buttons (Section 11). It dims and becomes non-interactive while a request is loading, in sync with the submit button's disabled state (Section 10).

## 8. Recommendation Cards

- **Arrangement:** Unchanged responsive grid — up to 3 per row on desktop, down to 1 per row on mobile (Section 9).
- **Card structure (refined hierarchy, top to bottom):**
  1. **Thin top accent hairline** (1px gradient, accent-blue fading to transparent) spanning the card width — a small recurring "premium" motif shared with the hero's ground-line treatment.
  2. **Eyebrow/rank tag** (optional, small, uppercase, secondary-gray): "RECOMMENDATION 1".
  3. **Make/Model/Year range** — card's primary heading, Inter 700 ~18–19px (e.g., "2019–2021 Honda CR-V").
  4. **Estimated price range** — shown as a pill/chip (accent-soft background, accent-blue text, small) labeled "Estimated price" so it visually reads as a callout without looking like a verified listing price.
  5. **"Why it fits"** — one sentence, Inter 400, ~15–16px, slightly larger/looser line-height than card body text so it reads as the hook.
  6. **Pros / Cons** — two side-by-side lists (stack to one column below ~400px card width); each item has a small tinted icon (check = `--color-success`, x = `--color-danger`), text stays in standard primary/secondary colors — no colored backgrounds.
  7. **Footer strip** — a hairline-divided bottom area with a small shield icon + reliability note, and a small wrench icon + estimated maintenance cost note, both in secondary-gray, visually de-emphasized but easy to scan at a glance.
  8. **"View Vehicle Photos" button** — a full-width secondary button below the footer strip (small top margin, no extra divider). Lower-emphasis than the form's accent-fill `.btn-primary`: transparent/`--color-surface-raised` background, 1px `--color-border` outline, accent-blue text, small camera/image glyph (same line-art icon style as the shield/wrench icons) to the left of the label. Same corner radius, Inter 600 label, and ~44–48px min-height tap target as other buttons, so it reads as part of the same button family without competing with primary CTAs for attention. Opens a Google Images search for the card's make/model/year in a new browser tab (`target="_blank"`, with `rel="noopener noreferrer"` for security) — a convenience link only, not a new data source, API, or image fetch.
- **Card container:** Same graphite surface/border treatment as the form card, for visual consistency. Height stays flexible (no truncation) to accommodate longer AI responses without breaking the grid (per PRD's "Long AI Response" state).
- **Hover (desktop only):** Subtle lift — `translateY(-4px)` plus the border brightening toward `--color-border-strong`/accent at low opacity (Section 11). No change in content on hover. The photos button gets its own independent hover state (border/text brightening toward `--color-accent-hover`, matching the existing button hover language), separate from the card-level lift.

## 9. Responsive Design

- **Breakpoints:** Unchanged — ~640px (mobile/tablet) and ~1024px (tablet/desktop).
- **Header:** Nav links hidden below 640px (Section 4); logo always visible.
- **Hero:** Two columns ≥ 1024px; single column (text, then illustration) below that; illustration shrinks and drops to ~70% opacity on mobile to keep focus on the headline/CTA.
- **How It Works:** Three columns ≥ 768px, stacks to one column below that.
- **Form:** Two-column field grid ≥ 640px collapses to one column below it. Vehicle Type and Priorities icon-card grids stay at 2-per-row down to the smallest supported width (rather than fully stacking) to limit scroll length and keep tap targets comfortable.
- **Form action row:** Below 640px, the "Clear Form" and "Get Recommendations" buttons stack full-width in a single column (Clear Form above Get Recommendations). At ≥ 640px they sit side by side, right-aligned as a pair, with Clear Form to the left of the primary submit button.
- **Recommendation cards:** 3-per-row ≥ 1024px, 2-per-row 640–1023px, 1-per-row below 640px. The "View Vehicle Photos" button stays full-width within its card at every breakpoint, so it remains easy to tap on narrow mobile layouts as well as desktop.
- **Touch targets:** All interactive controls (icon cards, pills, buttons, nav links, the photos button, the Clear Form button) maintain a minimum 44px (ideally 48px) tap height on touch devices.

## 10. Loading, Validation, and Error States

These continue to map to the 8 acceptance criteria in [PRD.md](./PRD.md); only the presentation is refined.

### Loading State
- **Submit button:** Shows an inline spinner and becomes disabled (unchanged behavior — prevents duplicate submissions).
- **Clear Form button:** Becomes disabled in sync with the submit button for the duration of the request (dimmed, non-interactive), so the form can't be reset out from under an in-flight AI request.
- **Results area:** Instead of a bare spinner + text, shows **3 skeleton placeholder cards** sized to match real recommendation cards, with a slow left-to-right shimmer sweep (CSS gradient animation, ~1.5s loop, respects reduced-motion — see Section 11). A short status line above the skeletons ("Finding your matches…") remains for screen-reader/text clarity. This replaces itself with real cards once the response arrives.

### Validation / Error States
- **Field-level validation errors** (invalid/out-of-range budget, zero priorities selected, blocked 4th priority): small inline text directly below the field, in `--color-danger`, with a small inline icon. On the first failed submit attempt, the invalid field gets one brief "shake" micro-animation (Section 11) to draw the eye — still localized, not a full banner.
- **Request-level errors** (API error, missing config): a banner at the top of the form — graphite surface, a thin `--color-warning`/`--color-danger` left border, small warning icon, off-white message text, and a retry affordance. Adds a brief slide-down/fade-in entrance (Section 11). Configuration errors never reveal internal details (no raw error messages, stack traces, or env var names) — unchanged from AGENTS.md Section 5/6.
- **Disclaimer:** Persistent, low-emphasis secondary-gray note near the form/results, unchanged in content and placement.

## 11. Motion & Animation

Motion stays "moderate but calm" — enough to feel crafted, never flashy or distracting.

- **Durations/easing:** 150–250ms for micro-interactions (hover, focus, selection), 300–400ms for entrances (cards, banners). Standard easing: `ease-out` for entrances, `ease` for hover/active toggles.
- **Allowed effects:**
  - Priority/Vehicle Type icon cards: on hover, a slight lift (`translateY(-2px)`) and border brightening; on selection, border + soft accent-tint fill transition in over ~150ms (no bounce/scale pop).
  - Buttons: slight lift + accent-hover color shift on hover; a brief "pressed" scale (`scale(0.98)`) on click.
  - Recommendation cards: fade+rise entrance (`opacity 0→1`, `translateY(8px→0)`) staggered slightly per card (~60ms offset) when results first render; lift on hover (Section 8).
  - Loading skeletons: shimmer sweep as described in Section 10.
  - Error banner: slide-down/fade-in entrance; invalid field: single short shake (≈300ms, small amplitude) on failed submit.
- **Explicitly avoided:** parallax scrolling, auto-playing carousels, continuous looping attention-grabbers outside the loading shimmer, bouncy/elastic easing, and any animation on page load beyond the first results render.
- **Reduced motion:** All transitions/animations are wrapped so `@media (prefers-reduced-motion: reduce)` disables shimmer sweeps, shakes, lifts, and entrance transitions, falling back to instant state changes. This is a new accessibility requirement introduced by this redesign.

## 12. Accessibility Notes

- Maintain WCAG AA contrast for text against both `--color-bg` and `--color-surface` (verify `--color-text-secondary` and `--color-text-muted` meet 4.5:1/3:1 thresholds respectively where used for body vs. large/meta text).
- All original SVG icons (logomark, hero illustration, vehicle-type icons) are decorative and marked `aria-hidden="true"`, exactly like the existing priority icons — meaning conveyed by adjacent text labels, not icon shape alone.
- Sticky header and hero CTA scroll targets must not trap focus; smooth-scroll respects `prefers-reduced-motion` (jumps instantly instead of animating scroll).
- Skeleton loading state keeps an accessible text equivalent ("Finding your matches…") for screen readers, not just the shimmer visual.

## 13. What Stays the Same

Per [AGENTS.md](./AGENTS.md), this redesign does not change:
- Form fields, defaults, validation rules, or the data sent to the API (PRD Section 5).
- The `/api/recommend` contract, the AI prompt/instructions, or any server-side logic (PRD Section 6–7).
- Security rules (API key handling, error message content) in AGENTS.md Section 5.
- The 8 acceptance-criteria states in PRD Section 8 — only their visual presentation (Section 10 above).
- Scope exclusions in PRD Section 9 (no accounts, no live inventory, no VIN lookup, etc.).

Sections 14 and 15 below are a later addition (post-demo enhancements, per PRD.md Sections 12–13) and are called out explicitly as new rather than folded silently into the sections above.

## 14. Post-Demo Enhancement: Vehicle Safety Recalls (Visual & Interaction Design)

Implements the feature defined in [PRD.md](./PRD.md) Section 12. Visual treatment only — see the PRD for the data source, API contract, and schema details.

- **Placement:** Inside each recommendation card (Section 8), a "Check Safety Recalls" button appears directly below the existing "View Vehicle Photos" button. On card widths that comfortably fit both labels, the two buttons sit side by side (each ~50% width); below that (including the single-column mobile layout), they stack full-width, "View Vehicle Photos" above "Check Safety Recalls" — the same responsive stacking logic already used for the form's action row (Section 9). **The card itself always stays compact** — clicking the button never grows or expands anything inline inside the card; all recall content renders in the modal described below.
- **Button style:** Same `.btn-secondary`-family treatment as "View Vehicle Photos" (transparent/`--color-surface-raised` background, 1px `--color-border` outline, Inter 600 label, min 44–48px tap target) so it reads as part of the same button family, not a new competing style. Its icon is a small original line-art triangular alert/shield glyph, tinted with the existing `--color-warning` token (already reserved for warnings/errors) so "safety" reads at a glance without introducing a new color. The button carries `aria-haspopup="dialog"` instead of toggling `aria-expanded`, since it opens a modal rather than an inline disclosure.
- **Modal dialog:** Clicking the button opens a single shared, centered modal (implemented with the native HTML `<dialog>` element and `showModal()`) rather than expanding content inside the card. A dimmed backdrop (`rgba(0, 0, 0, 0.6)`-style scrim, consistent with the dark theme) covers the rest of the page while it's open. The dialog box itself uses `--color-surface-raised` with a `--color-border` outline and the card's existing `--radius-md`/`--radius-lg` corner treatment, so it still reads as part of the same visual system.
  - **Header (fixed):** the vehicle's make/model/year range plus "Safety Recalls" as the modal title (Inter 600, matching card heading weight), and a small borderless "✕" icon button (secondary-gray, `--color-accent` on hover, same min ~36px tap target convention as other icon-only controls) with the accessible name "Close safety recalls".
  - **Body (scrollable):** everything below the header — the "Official NHTSA Data" badge, the year selector, the recall list, and the disclaimer — sits in a scrollable container with a `max-height` relative to the viewport, so a long recall list scrolls within the modal instead of growing the page. On mobile widths the modal expands to nearly fill the viewport (large, touch-friendly content area, minimal side margins); on desktop it's a centered dialog with a comfortable max-width (e.g., ~560–600px) and generous side margins.
  - **Closing:** the close button, the <kbd>Esc</kbd> key, and a click on the dimmed backdrop outside the dialog's content all close the modal equivalently (all three map to the same native `<dialog>` close behavior). Closing never discards the card's cached recall data — re-opening the modal for the same card re-renders the cached result instantly with no re-fetch, unless the previous attempt errored.
- **"Official NHTSA Data" badge:** A small uppercase tag (Inter 600, ~11px, `letter-spacing: 0.08em`, `--color-text-secondary`) on a `--color-surface-sunken` chip with a `--color-border-strong` outline, placed at the top of the modal body. This is deliberately styled differently from the "Estimated price" chip (Section 8, which uses `--color-accent-soft`/`--color-accent`) so AI-estimated content and official government data are never visually confused.
- **Recall entries (collapsible):** Each recall is its own collapsible section using the native `<details>`/`<summary>` elements rather than an always-expanded text block. The `<summary>` is the affected **component name** (Inter 600, ~14px) and doubles as the section heading, with the browser's native disclosure marker kept as a clear, low-effort expand/collapse affordance; entries start collapsed so a modal with many recalls stays scannable. Expanding a `<summary>` reveals the summary and consequence (Inter 400, ~13–14px, secondary-gray), then the remedy (same style), then a muted ~12px meta line with the NHTSA campaign number, report date, and a "View on NHTSA.gov" link. Entries are separated by hairline dividers (`--color-border`), matching the pros/cons and footer-strip dividers already used in the card (Section 8).
- **Disclaimer line:** A persistent, muted secondary-gray note pinned at the bottom of the modal body (inside the scrollable area) reusing the form disclaimer's visual weight (Section 7): *"Not a vehicle history report. Always verify a specific vehicle's history and recall status by VIN before buying."*
- **Loading state:** The button shows the same inline spinner used elsewhere (Section 7/10); the modal body shows a short "Checking NHTSA recalls…" status line plus one or two small skeleton lines (same shimmer treatment as Section 10's skeleton cards, scaled down to the modal's width).
- **Empty state (no recalls found):** A single reassuring line of body text — *"No NHTSA recall records found for this model year."* — plus the same disclaimer line, no extra iconography needed beyond the existing badge.
- **Error state:** Same inline error-banner visual language as the form's request-level errors (Section 10) — thin `--color-danger` left border, small warning icon, message text, and a "Try Again" text action — scaled to the modal's width rather than the full form width.
- **Motion:** The modal fades/scales in (~150–200ms, `ease-out`) using the browser's native `<dialog>`/`::backdrop` transition where supported, consistent with Section 11's "moderate but calm" guidance, and respects `prefers-reduced-motion` (shows/hides instantly instead of animating). Recall entries expand/collapse using the browser's native `<details>` toggle (instant, no custom animation needed).
- **Accessibility:** The modal traps focus while open and returns focus to the triggering "Check Safety Recalls" button on close (native `<dialog>` + `showModal()` behavior), and is labeled via `aria-labelledby` referencing its visible title (so the accessible name always matches what's on screen). Decorative icons remain `aria-hidden="true"` per Section 12 above. Collapsible recall entries use native `<details>`/`<summary>` semantics, which are keyboard-operable (<kbd>Enter</kbd>/<kbd>Space</kbd> on the summary) and expose expanded/collapsed state to assistive tech without extra ARIA.

## 15. Post-Demo Enhancement: Context-Aware AI Chatbot (Visual & Interaction Design)

Implements the feature defined in [PRD.md](./PRD.md) Section 13. Visual treatment only — see the PRD for the data flow, API contract, and prompt/context details.

- **Placement:** A new section directly below the Results section, sharing the page's centered `max-width: 1200px` container and the same vertical section spacing as the rest of the page (Section 6). It is not rendered until the first successful recommendations result exists, matching how the Results area itself stays empty until success.
- **Container:** Same graphite surface/border/corner-radius card treatment as the form card and recommendation cards (Section 7/8). Heading **"Ask AI Advisor"** (Inter 700, ~22px, matching the form's section-heading treatment) with a one-line secondary-gray subtitle (e.g., "Ask about reliability, maintenance costs, performance, or how your recommendations compare.").
- **Example-question chips:** A wrapping row (not a horizontal scroll) of small pill buttons — "Which car is the most reliable?", "Which car has the lowest maintenance cost?", "Which car is best for daily driving?" — styled as lower-emphasis secondary chips (`--color-surface-raised`, `--color-border`, hover brightening toward `--color-border-strong`). Tapping one populates and sends that question; this is a convenience shortcut only, not a new data path.
- **Message thread:** A scrollable region with a bounded max-height (~420px desktop, ~320px mobile) so the page doesn't grow unbounded as the conversation lengthens; internal scrolling only, with the same hairline-divider, no-heavy-shadow aesthetic as the rest of the site. Marked `aria-live="polite"` so screen readers announce new AI replies without the user needing to re-navigate into the thread.
  - **User messages:** right-aligned bubble, `--color-accent-soft` fill, `--color-text` text, rounded corners (12px, matching the card radius family at a smaller scale) with a slightly sharper trailing corner as a lightweight chat-bubble cue (no skeuomorphic tail graphic).
  - **AI messages:** left-aligned bubble, `--color-surface-raised` fill with a `--color-border` outline, same rounded-corner treatment with the sharper corner on the leading edge, prefixed by a small reuse of the existing logomark glyph (Section 4) at reduced size, `aria-hidden="true"`.
  - **Typing indicator:** three small dots in `--color-text-muted` with a gentle staggered fade/scale loop (same shimmer/skeleton motion family as Section 10/11), shown in place of the next AI bubble while waiting; under `prefers-reduced-motion`, this becomes static "Thinking…" text instead of animated dots.
  - **Error bubble:** a muted, system-style bubble (styled as neither user nor AI) using the same `--color-danger` accent treatment as other request-level errors (Section 10), with a small inline "Try Again" text action beside the preserved failed message.
- **Composer (input row):** Pinned at the bottom of the chat card — a multi-line auto-growing text field using the same input styling language as Section 7 (`--color-surface-raised` background, `--color-border`, accent focus ring) plus a "Send" button reusing the `.btn-primary` treatment (accent-blue fill, spinner-on-send state matching the existing submit button, Section 7/10), with the same minimum 44–48px tap target as every other button on the site.
- **Character-limit hint:** A small muted counter/hint (e.g., "0/500") below the composer, matching the visual weight of the existing field hints (Section 7); it turns `--color-danger` only once the cap is reached/exceeded.
- **Responsive:** The composer input and Send button sit side by side on wider screens and stack (input above, full-width Send button below) below ~480px, mirroring the form action row's existing mobile-stacking pattern (Section 9). Example-question chips wrap across multiple lines rather than requiring a swipe/scroll gesture.
- **Motion:** New messages use the same fade+rise entrance as recommendation cards (Section 11), without the staggered per-card delay since chat messages arrive one at a time; all chat motion respects `prefers-reduced-motion` the same way as the rest of the site.
- **Accessibility:** The composer's text field has an associated label even if visually minimal (e.g., a visually-hidden `<label>` reading "Ask a question about your recommendations"), consistent with the labeling rigor already required in Section 12.
