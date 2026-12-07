# AGENTS.md — Instructions for AI Coding Agents

This file guides any AI coding agent (or human contributor) implementing the AI Car Buying Advisor. It is binding for all code written in this repository. It summarizes and operationalizes [PROPOSAL.md](./PROPOSAL.md), [PRD.md](./PRD.md), and [DESIGN.md](./DESIGN.md) — read those first for full context. If anything here ever conflicts with those documents, stop and ask the project owner rather than guessing.

## 1. Project Overview and Goals

The AI Car Buying Advisor is a simple website that helps a budget-conscious college student compare new and used vehicles. The user fills out a short form (budget, condition, vehicle type, up to 3 priorities), and the site returns up to three AI-generated vehicle recommendations with explanations, pros, and cons.

**Goals for v1:**
- Ship a small, working, realistic project — not a car marketplace.
- Demonstrate a clean client → server-side function → AI provider flow with the API key fully hidden from the browser.
- Make the 8 acceptance criteria in [PRD.md](./PRD.md) Section 8 pass.
- Match the look and feel defined in [DESIGN.md](./DESIGN.md).

Do not add features, pages, or complexity beyond what PROPOSAL.md, PRD.md, and DESIGN.md describe.

## 2. Technology Stack and File Structure

**Stack (already decided — do not change without explicit approval):**
- Frontend: Plain HTML, CSS, and JavaScript. No frontend framework (no React/Vue/etc.) and no build step/bundler.
- Backend: Vercel serverless functions (Node.js) as the server-side layer.
- AI provider: OpenRouter API, using the class-provided API key and the instructor-authorized model.
- No database, no user accounts, no server-rendered templating. Each request is stateless.

**Expected file structure:**

```
/
├── index.html              # Single page: header, form, results area
├── css/
│   └── styles.css          # All styles; CSS custom properties for the color palette
├── js/
│   └── main.js             # Form handling, validation, fetch to /api/recommend, rendering results
├── api/
│   └── recommend.js        # Vercel serverless function: validates input, calls OpenRouter, returns recommendations
├── PROPOSAL.md
├── PRD.md
├── DESIGN.md
├── AGENTS.md
├── .env.local              # Local-only env vars (gitignored, never committed)
├── .gitignore              # Must exclude .env*, node_modules, etc.
└── package.json             # Only if a dependency (e.g., an OpenRouter/HTTP client) is needed
```

Keep the structure flat and minimal. Do not introduce additional pages, routes, or folders unless a feature in PRD.md requires it.

## 3. Coding Conventions

- Write plain, modern JavaScript (ES6+): `const`/`let`, arrow functions, template literals, `async`/`await`. No TypeScript, no transpilation.
- Keep `main.js` organized into small, named functions (e.g., `validateForm`, `renderRecommendations`, `showError`, `setLoading`) rather than one large script.
- Naming: `camelCase` for JS variables/functions, `kebab-case` for CSS classes and HTML ids, descriptive names over abbreviations.
- Indentation: 2 spaces across HTML/CSS/JS. Keep formatting consistent within each file.
- Comments: only where logic isn't self-explanatory (e.g., validation edge cases, AI prompt structure). Do not narrate obvious code.
- Prefer CSS custom properties (e.g., `--color-bg`, `--color-accent`) defined once in `:root` for the palette in DESIGN.md, instead of repeating hex values.
- No inline `style=` attributes or inline `<script>` blocks for logic — keep CSS in `styles.css` and JS in `main.js`.

## 4. Design and UI Requirements

Implement the visual design exactly as specified in [DESIGN.md](./DESIGN.md), including:
- Color palette: charcoal background (`#0B0C0F`), graphite surfaces (`#17191D`, `#1F2126`), blue accent (`#3B82F6`) with a low-opacity accent-soft tint for selected states, silver-white primary text (`#F2F3F5`), silver-gray secondary text (`#9CA3AF`), hairline borders (`#2A2D33`). No gradients beyond the hero glow/hairline highlights, no neon colors or flashy effects.
- Typography: Inter for all UI/body text; Space Grotesk reserved only for the hero headline and major section headings; hierarchy otherwise built via font weight, not multiple families.
- Layout: single page (Header → Hero → How It Works → Form → Results), sticky header with logomark + two anchor nav links, centered content with `max-width: 1200px`, form in a card, Vehicle Type and Priorities as selectable icon cards (not checkboxes/plain pills), recommendation cards in a responsive grid.
- All automotive "imagery" (logomark, hero illustration, vehicle-type icons) is original hand-drawn line-art SVG — never stock photography or a real manufacturer's likeness/logo.
- Pros/cons: side-by-side lists with small check/x icons tinted green/red — never full colored backgrounds.
- Responsive behavior: standard breakpoints (~640px, ~1024px); priority/vehicle-type icon cards stay 2-per-row on mobile; recommendation cards go 1-per-row on mobile; header nav links hide below 640px.
- Loading state: spinner on the submit button plus skeleton placeholder cards (shimmer) in the results area.
- Errors: subtle banner (muted border + icon) for request-level errors; inline text below the field (plus a one-time shake on first invalid submit) for field-level validation errors.
- Motion stays subtle per DESIGN.md Section 11 and must respect `prefers-reduced-motion`.

If a design detail is ambiguous, follow the closest existing pattern in DESIGN.md rather than inventing a new style.

## 5. AI API Integration and Security Rules

These rules are non-negotiable:

- **Never expose the OpenRouter API key (or any secret) in frontend code, HTML, client-side JS, or commit history.** The browser must never see the key.
- All calls to OpenRouter happen only inside the `api/recommend.js` serverless function, which runs server-side on Vercel.
- Store the API key and the instructor-authorized model name in environment variables (e.g., `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`), configured in Vercel's project settings and, for local development, in a `.env.local` file that is excluded via `.gitignore` and never committed to GitHub.
- The frontend only calls your own endpoint (e.g., `POST /api/recommend`) with the user's form data as JSON. It never calls OpenRouter directly.
- The serverless function builds the structured prompt described in [PRD.md](./PRD.md) Section 6 (recommend up to 3 vehicles, consider condition, return make/model/year, price range, why it fits, pros/cons, reliability note, maintenance note; avoid inventing exact dealership prices or availability; flag uncertainty).
- If `OPENROUTER_API_KEY` (or model) is missing at runtime, the function must return a generic error (e.g., "Service is temporarily unavailable") and must not leak the variable name, stack trace, or any config details to the client.
- Set a reasonable timeout/error handling around the OpenRouter call so a slow or failed upstream request surfaces as a clean error response, not a hang or unhandled exception.

## 6. Input Validation and Error Handling

Validate on **both** the client and the server — client-side validation is for UX, server-side validation is the real guard since requests can bypass the browser.

Rules (from [PRD.md](./PRD.md) Section 5):
- **Budget:** required, numeric, between $3,000 and $1,000,000 inclusive. Reject negative, zero, non-numeric, and out-of-range values with a clear message; do not send/process the request.
- **Condition:** required; defaults to "Either".
- **Vehicle Type:** required; defaults to "No Preference".
- **Priorities:** at least 1, at most 3. Block a 4th selection outright in the UI (don't silently replace an existing one). Reject submission server-side if the payload somehow contains 0 or more than 3 priorities.

Error handling expectations:
- Field-level validation errors render inline, directly under the relevant field.
- Request-level errors (API failure, missing config) render as a banner at the top of the form, with a friendly message and a way to retry, per DESIGN.md Section 8.
- The serverless function should return consistent JSON error shapes (e.g., `{ "error": "message" }`) with appropriate HTTP status codes (400 for validation, 500/502 for upstream/config failures) so the frontend can branch on status.
- Never let an unhandled exception in `api/recommend.js` return a raw stack trace to the client.

## 7. Testing Requirements

This is a small project without a dedicated test framework requirement, but before considering any feature "done," manually verify all 8 acceptance criteria in [PRD.md](./PRD.md) Section 8:

1. Empty state shows the form with no recommendations.
2. Loading state shows a spinner and disables the submit button during the request.
3. Success state returns up to 3 relevant recommendations for a sample input (e.g., $30,000, used, SUV, reliability + comfort).
4. Invalid budget (negative, zero, non-numeric, or out-of-range) is rejected with a clear message and no request is sent.
5. Missing/invalid preferences (empty budget, zero priorities, 4th priority attempt) are blocked with clear messages.
6. API error (simulate by temporarily breaking the upstream call) shows a friendly error and allows retry.
7. A long AI response renders without breaking the card layout.
8. Missing API key/config produces a generic, non-leaking error.

When adding or changing code, re-check any of these 8 states that your change could plausibly affect before calling the work complete.

## 8. Scope Restrictions for v1

Only implement the 5 core features from [PRD.md](./PRD.md) Section 3:
1. Car Preference Form
2. AI Recommendations (up to 3)
3. Car Comparison (why it fits, pros, cons)
4. Helpful Warnings / disclaimers (including that prices/maintenance costs are AI-generated estimates, not real-time market data)
5. Responsive Design

**Do not implement**, even if convenient or "nice to have," anything from the PRD's Later list:
- User accounts / saved searches
- Live dealership inventory & real-time pricing
- VIN lookup / vehicle history reports
- Side-by-side comparison table view
- Sharing results via link
- Email/PDF export of recommendations
- Multi-language support
- Financing/loan payment calculator

If a task seems to require one of these, stop and flag it rather than building it.
