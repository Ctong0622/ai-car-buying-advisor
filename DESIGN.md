# AI Car Buying Advisor — Design Document (DESIGN.md)

This document defines the visual design for v1 of the AI Car Buying Advisor, based on [PROPOSAL.md](./PROPOSAL.md) and [PRD.md](./PRD.md). The goal is a modern, clean, professional, automotive-inspired look that stays simple and realistic to implement with plain HTML/CSS/JS.

## 1. Visual Style

- **Overall feel:** Premium, minimal, automotive-inspired — like a dark showroom at night rather than a flashy ad. Calm and trustworthy, not playful.
- **Avoid:** Excessive gradients, neon colors, and flashy effects/animations. Keep motion minimal (simple fades/transitions only, e.g., on card appearance or button states).
- **Surfaces:** A dark background with slightly lighter "card" surfaces creates depth without needing shadows or gradients. Borders are subtle, not heavy.

## 2. Color Palette

| Role | Color | Hex |
|---|---|---|
| Page background | Dark navy/charcoal | `#101820` |
| Card/panel background | Slightly lighter charcoal | `#1C2633` |
| Accent (buttons, links, selected states) | Modern blue | `#3B82F6` |
| Primary text | Off-white | `#F8FAFC` |
| Secondary text | Muted gray | `#94A3B8` |
| Borders / dividers | Subtle slate | `#334155` |
| Positive signal (pros icon only) | Muted green | `#4ADE80` (used only as a small icon tint, not a background fill) |
| Negative signal (cons icon only) | Muted red | `#F87171` (used only as a small icon tint, not a background fill) |
| Error/warning banner border | Muted amber/red | `#F87171` at low opacity for the left border/icon only |

Rules:
- No bright/neon saturation — all accent and signal colors are used at moderate saturation against the dark background.
- Green/red are reserved strictly for small pros/cons icons (Section 6) and are never used as full backgrounds, keeping the palette calm.

## 3. Typography

- **Font family:** Inter for all headings, body text, buttons, and form labels, with a system sans-serif fallback stack: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
- **Hierarchy via weight, not multiple families:**
  - Page title / H1: Inter, 700 (bold), ~28–32px
  - Section headings (form legend, "Your Recommendations"): Inter, 600 (semibold), ~20–22px
  - Card titles (make/model/year): Inter, 600 (semibold), ~18px
  - Body text / descriptions: Inter, 400 (regular), ~15–16px
  - Secondary/meta text (reliability note, disclaimer): Inter, 400 (regular), ~13–14px, secondary gray color
  - Buttons / labels: Inter, 500 (medium), ~15px

## 4. Page Layout

- **Flow:** Single page. The form sits at the top; after submission, recommendation cards appear directly below the form (form remains visible and editable, supporting the PRD's "edit and re-submit" flow).
- **Header:** Simple header at the very top with the site logo/title only (e.g., "AI Car Buying Advisor"), using the accent blue or off-white text on the page background. No navigation links needed for v1.
- **Content width:** A centered column with `max-width: 1200px` and comfortable side padding (e.g., 24px), so the 3 recommendation cards can sit side-by-side on wide screens while the form stays readable.
- **Vertical rhythm:** Generous spacing between header, form, and results sections (e.g., 32–48px) to keep the layout uncluttered.

## 5. Input Form Design

- **Container:** The entire form is grouped inside a single card/panel using the card background color (`#1C2633`) with a subtle border (`#334155`) and rounded corners (e.g., 12px radius).
- **Desktop layout:** Two-column grid for compact fields — e.g., Budget and Condition share a row, Vehicle Type takes the next row (or shares with another short field). Priorities span the full width below, since the icon-card grid needs more room.
- **Field styling:** Dark input backgrounds slightly different from the card (or same card color with a visible border), off-white text, accent-blue focus ring/border on focus. Labels use medium-weight Inter above each field.
- **Priorities control:** Selectable **icon cards** — small square/rounded cards each with an icon (e.g., shield for reliability, gauge for performance, seat for comfort, fuel pump for fuel economy, star for luxury) plus a label underneath. Unselected cards use the card background with a subtle border; selected cards fill with the accent blue (or get an accent-blue border + light blue tint) to clearly show selection. A 4th selection attempt is visually blocked (the card simply doesn't toggle on, per PRD Section 5) — optionally paired with a brief inline note like "Up to 3 priorities."
- **Submit button:** Full-width or right-aligned primary button in accent blue with off-white text, medium font weight, rounded corners matching the card radius.

## 6. Recommendation Cards

- **Arrangement:** A responsive grid — 3 cards per row on wide desktop screens, wrapping to fewer per row as the viewport narrows (down to 1 per row on mobile, per Section 7).
- **Card structure (top to bottom):**
  1. **Make/Model/Year range** — largest, boldest text in the card (the primary heading), e.g., "2019–2021 Honda CR-V."
  2. **Estimated price range** — secondary but still prominent, directly under the heading, clearly labeled "Estimated price" to reinforce it's not a verified figure.
  3. **"Why it fits"** — one sentence in regular weight, slightly larger than body text, acting as the hook.
  4. **Pros / Cons** — two side-by-side lists (stacking to one column on narrow cards if needed).
  5. **Reliability note** and **estimated maintenance cost note** — smaller secondary-gray text near the bottom of the card, visually de-emphasized but still readable.
- **Pros/Cons styling:** Each list item has a small icon (check for pros, x for cons). Only the icon is tinted — green (`#4ADE80`) for pros, red (`#F87171`) for cons — while all text stays in the standard primary/secondary text colors. No colored backgrounds, keeping the calm/premium feel.
- **Card container:** Same card background and border treatment as the form, for visual consistency across the page.

## 7. Responsive Design

- **Breakpoints:** Standard breakpoints — roughly 640px (mobile/tablet boundary) and 1024px (tablet/desktop boundary).
- **Form on mobile (< 640px):** Two-column field grid collapses to a single column (fields stack full-width). The priority icon cards stay in a 2-per-row grid (rather than fully stacking) to save vertical space while remaining tappable.
- **Recommendation cards on mobile:** One card per row, full width, stacked vertically in submission order.
- **Tablet (≥ 640px, < 1024px):** Form grid may keep two columns where space allows; recommendation cards may show 2 per row before moving to the full 3-per-row desktop layout at ≥ 1024px.
- **Touch targets:** Icon cards, buttons, and form controls maintain comfortable tap sizes (minimum ~44px height) on mobile.

## 8. Loading and Error States

These map directly to the 8 acceptance criteria in [PRD.md](./PRD.md).

### Loading State
- While the AI request is in flight, the submit button shows a spinner and becomes disabled (preventing duplicate submissions).
- Below the form, in the area where recommendation cards will appear, show a simple spinner plus short status text (e.g., "Finding your matches...") instead of the cards. This replaces itself with the results once the response arrives.

### Error / Validation States
- **Field-level validation errors** (invalid/out-of-range budget, zero priorities selected, blocked 4th priority): shown as small inline text directly below the specific field, in the muted red/amber tone, without a full banner — fast and localized feedback.
- **Request-level errors** (API error, missing API key/config): shown as a **subtle banner** at the top of the form — dark card background, a thin muted red/amber left border, a small warning icon, and off-white text describing the problem plus a way to retry (e.g., "Something went wrong. Please try again."). Configuration errors never reveal internal details (e.g., no raw error messages or key names).
- **Disclaimer:** A persistent, low-emphasis note (secondary-gray text, small font) near the form and/or results reminds the user that prices, availability, and maintenance costs are AI-generated estimates, not real-time market data, and should be verified before purchase.

### Long AI Response
- Cards use flexible height (no fixed/truncated height) so longer pros/cons lists or notes simply make the card taller without breaking the grid layout or overlapping adjacent cards.
