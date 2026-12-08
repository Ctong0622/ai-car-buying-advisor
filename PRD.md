# AI Car Buying Advisor — Product Requirements Document (PRD)

## 1. Overview

The AI Car Buying Advisor is a simple website that helps a budget-conscious user compare new and used vehicles by entering their budget, condition preference, vehicle type, and priorities. The site sends these inputs to an AI model with custom instructions and returns up to three personalized vehicle recommendations, each with an explanation, pros, and cons.

This PRD defines the scope for the first version (v1) of the project. It expands on [PROPOSAL.md](./PROPOSAL.md) with concrete, testable requirements.

## 2. Target User

**Primary persona:** A college student in the United States who is planning to buy a car. They have a limited budget and are not familiar with different car models, reliability ratings, or maintenance costs. They want personalized car recommendations based on their budget, lifestyle, and driving preferences.

- **Technical comfort:** Average comfort with websites and forms. No assumption of car or technical expertise.
- **Primary device:** Laptop/desktop first (the UI should still be usable on a phone, see Responsive Design below).

## 3. Core Features (v1 Scope)

v1 is intentionally limited to five features. No additional features are in scope for this version.

1. **Car Preference Form** — Collects budget, condition (new/used/either), vehicle type, and up to 3 priorities.
2. **AI Recommendations** — Generates up to three personalized vehicle suggestions based on the form inputs.
3. **Car Comparison** — Each recommendation includes a "why it fits" explanation, pros, and cons so the user can compare options.
4. **Helpful Warnings** — Persistent disclaimer reminding the user to verify current prices, availability, and vehicle condition/history before buying, and clearly stating that all vehicle prices and maintenance costs shown are AI-generated estimates, not real-time market data.
5. **Responsive Design** — The layout remains readable and usable on both laptop and phone screen sizes.

## 4. User Flow

1. User opens the website and sees the Car Preference Form (empty state, no recommendations shown).
2. User enters a budget in USD.
3. User selects a condition: New, Used, or Either (pre-selected default: Either).
4. User selects a vehicle type: Sedan, SUV, Coupe, or No Preference (pre-selected default: No Preference).
5. User selects at least 1 and up to 3 priorities (e.g., reliability, performance, comfort, fuel economy, luxury). At least one priority is required to submit.
6. User clicks the "Get Recommendations" button.
7. While the request is processing, the website shows a loading indicator and disables the submit button to prevent duplicate submissions.
8. On success, the website displays up to three AI-generated recommendations, each with: make/model/year range, estimated price range, why it fits (1 sentence), 2–3 pros, 2–3 cons, a reliability note, an estimated maintenance cost note, and a "View Vehicle Photos" button (Section 10).
9. User may edit any form inputs and re-submit to get new recommendations, without needing to refresh or restart the page. At any point (except while a request is in progress), the user may instead click "Clear Form" (Section 11) to reset the form to its defaults and clear any recommendations/errors.
10. If the request fails, the website shows a friendly error message and lets the user try again without losing their entered inputs.

## 5. Input Validation Rules

| Field | Rule |
|---|---|
| Budget | Required. Numeric only. Must be between **$3,000** and **$1,000,000**. Negative numbers, zero, non-numeric text, and out-of-range values are rejected with a clear inline message, and no request is sent. |
| Condition | Required. Defaults to "Either" if the user does not change it. |
| Vehicle Type | Required. Defaults to "No Preference" if the user does not change it. |
| Priorities | At least 1 and at most 3 must be selected. Attempting to select a 4th priority is blocked — the new selection is not applied, and the user must deselect an existing priority first. Submitting with zero priorities selected shows a validation message and blocks submission. |

General rule: the "Get Recommendations" button only sends a request once all required fields pass validation. Validation messages appear next to the relevant field and do not require a page reload.

## 6. AI Recommendations

**Provider:** OpenRouter API, using the class-provided API key and the model authorized by the instructor. The API key is stored in environment variables and is never exposed to the browser.

**Instructions given to the AI** (not a general chatbot — a structured, purpose-built prompt):

- Recommend up to three vehicles that fit the user's budget and selected preferences.
- Treat the budget as both a maximum spending limit and a guide to the vehicle segment the user expects (e.g., economy vs. premium). Generally favor vehicles priced between 70–100% of the stated budget when suitable options exist, while still recommending a less expensive vehicle when it is a clearly stronger match for the user's priorities. Never recommend a vehicle priced above the stated budget. Higher budgets may surface newer model years, higher trims, premium brands, or performance-oriented models when appropriate.
- Consider both new and used cars depending on the user's condition selection.
- For each recommendation, return: make/model/year range, an estimated price range, a one-sentence explanation of why it fits, 2–3 pros, 2–3 cons, a brief reliability note, and a brief estimated maintenance cost note.
- Weight the explanation and pros/cons toward the user's selected priorities (e.g., reliability, performance, comfort, fuel economy, luxury).
- Avoid inventing exact dealership prices or claiming a specific vehicle is currently available at a specific dealer.
- Explain uncertainty when information may be outdated (e.g., prices fluctuate, especially for used cars).
- Use simple, easy-to-compare language suitable for someone unfamiliar with car shopping.

**Important:** All estimated price ranges and maintenance cost notes are AI-generated estimates based on general knowledge, not real-time market data. The website must clearly label them as estimates (see the Helpful Warnings feature) and must never present them as verified current prices.

**Sample input/output** (from the AI technical experiment in the proposal):
- Input: Budget $30,000, Used, SUV, priorities = Reliability + Comfort.
- Output: Up to three realistic used SUVs with estimated price ranges, why each fits, pros/cons, reliability note, and maintenance cost note.

## 7. Technical Approach

- **Frontend:** Plain HTML, CSS, and JavaScript (no framework). Responsive layout for laptop and phone.
- **Backend:** Vercel serverless functions act as the server-side layer between the frontend and the AI provider.
- **AI Integration:** The serverless function calls the OpenRouter API with the class-provided key and the instructor-authorized model, passes the user's form inputs plus the structured instructions (Section 6), and returns the parsed recommendations to the frontend.
- **Secrets:** The OpenRouter API key is stored only in Vercel environment variables and is read server-side. It is never sent to or readable by the browser.
- **No database/accounts:** v1 does not store personal information, user accounts, or past searches. Each session is stateless.

## 8. Acceptance Criteria

The following 8 states must all pass before v1 is considered complete (carried over from [PROPOSAL.md](./PROPOSAL.md)):

1. **Empty State** — Opening the site with no input shows the form with clear instructions and no recommendations.
2. **Loading State** — Submitting valid preferences shows a loading indicator and prevents accidental repeated submissions.
3. **Success State** — Submitting a $30,000 budget, used SUV, reliability + comfort returns up to three relevant recommendations with explanations, pros, and cons.
4. **Invalid Budget** — Entering a negative number, zero, or non-numeric text shows a clear validation message and does not send the request. Entering a budget below $3,000 or above $1,000,000 is also rejected with a clear validation message, and no request is sent.
5. **Missing Preferences** — Leaving the budget empty and submitting prompts the user to enter a valid budget. Submitting with zero priorities selected shows a validation message and blocks submission. Attempting to select a 4th priority is blocked, and the existing 3 selections remain unchanged.
6. **API Error** — When the AI service is unavailable or the request fails, the site shows a friendly error message and allows retry.
7. **Long AI Response** — A response with several priorities and more text remains readable without breaking the layout.
8. **Missing API Configuration** — If the server-side function runs without a valid API key, the site shows an understandable error without revealing private configuration details.

## 9. Later (Out of Scope for v1)

The following are explicitly deferred to a future version and are not part of the current project scope:

- User accounts / saved searches
- Live dealership inventory & real-time pricing
- VIN lookup / vehicle history reports (Section 12's recall lookup is by make/model/year only — not by VIN — and is explicitly not a vehicle history report; see Section 12 for the distinction)
- Side-by-side comparison table view
- Sharing results via link
- Email/PDF export of recommendations
- Multi-language support
- Financing/loan payment calculator

## 10. Post-v1 Enhancement: Vehicle Photos Button

**Background:** During user testing (see [README.md](./README.md), User Test section), Larry Liu suggested adding photos of the recommended vehicles so users could better recognize and understand the different car models being suggested.

**Scope of this change:** A small addition to the existing Car Comparison feature (Section 3, item 3) — no new v1 features, pages, APIs, or dependencies are introduced.

- Each recommendation card gets a **"View Vehicle Photos"** button, placed below the existing reliability/maintenance footer.
- Clicking the button opens a **Google Images search** for that recommendation's make/model/year in a **new browser tab**, using only a URL the browser already knows how to open (no new API calls, no new third-party SDK, no stored/fetched images).
- The search query is built from the recommendation's existing `makeModelYear` value (e.g., "2019-2021 Honda CR-V") and must be safely URL-encoded before being inserted into the Google Images URL.
- This button is a convenience link only. It does not change the AI prompt/response shape (Section 6), does not add a new request to the serverless backend, and the photos shown on Google Images are not vetted or curated by this app — they are just a helpful visual reference, consistent with the existing disclaimer that all details should be independently verified before buying.
- Works the same way on desktop and mobile (opens a new tab/window per the platform's normal behavior for `target="_blank"` links).

## 11. Post-v1 Enhancement: Clear Form Button

**Background:** A simple "Clear Form" control was requested so a user can reset the Car Preference Form to a blank/default state and start over without reloading the page.

**Scope of this change:** A small addition alongside the existing Car Preference Form feature (Section 3, item 1) — no new v1 features, pages, APIs, or dependencies are introduced, and it does not alter the AI Recommendations logic (Section 6) in any way.

- A **"Clear Form"** button sits next to the existing "Get Recommendations" button in the form's action row.
- Clicking it, without reloading or navigating away from the page:
  - Clears the budget field (and its live preview).
  - Resets Condition back to its default, "Either" (Section 5).
  - Resets Vehicle Type back to its default, "No Preference" (Section 5).
  - Deselects all selected Priorities.
  - Clears any field-level validation messages (budget, priorities) and any request-level error banner.
  - Removes any previously displayed AI recommendations from the results area.
- It is a client-side-only reset of the form and results UI; it never calls the serverless function or the AI provider.
- While an AI request is in progress (Section 4, step 7), the "Clear Form" button is disabled, matching the existing submit-button disabling behavior, so the two controls stay in sync and avoid an inconsistent in-flight state.
- Works the same way on desktop and mobile; the button remains a comfortable tap target per the Responsive Design feature (Section 3, item 5).

## 12. Post-Demo Enhancement: Vehicle Safety Recalls

**Background:** During the final project demo, the professor suggested strengthening the site's credibility by surfacing real, verifiable safety information alongside the AI-generated recommendations, rather than relying solely on the AI's general knowledge.

**Scope of this change:** Adds one new control ("Check Safety Recalls") to each existing recommendation card (Section 3, item 3 / Section 8 of DESIGN.md) and one new serverless endpoint. It does not change the Car Preference Form, its validation rules, or the core AI Recommendations prompt (Sections 5–6), aside from the minimal structured-field addition described below that is required to look up recalls reliably. **This is not a VIN lookup or a vehicle history report (e.g., CARFAX).** It only surfaces official U.S. government manufacturer recall campaigns for the recommended make, model, and model-year range — it does not check any specific vehicle's accident history, title history, or ownership history, and it never asks the user for a VIN.

**Data source:** The [NHTSA Recalls API](https://api.nhtsa.gov/recalls/recallsByVehicle) — a free, public, no-API-key-required U.S. government endpoint. Verified during this planning pass with live requests:
- `GET https://api.nhtsa.gov/recalls/recallsByVehicle?make=honda&model=accord&modelYear=2015` → HTTP 200, `{"Count":5, "results":[...]}` with real recall records (campaign numbers, summaries, consequences, remedies, report dates).
- `GET https://api.nhtsa.gov/recalls/recallsByVehicle?make=honda&model=cr-v&modelYear=2020` → HTTP 200, `{"Count":7, ...}`.
- A request with a nonsense make/model, or a missing `modelYear`, returns HTTP **400** but with the *same* JSON shape, `{"Count":0,"Message":"Results returned successfully","results":[]}` — NHTSA does not distinguish "no matching vehicle" from "no recalls found" in the payload itself, so the backend must treat any response that parses into this shape as a valid "zero recalls" result regardless of HTTP status, and reserve true error handling for network failures, timeouts, or unparseable bodies.
- The endpoint takes exactly one `modelYear` per request (not a range) and requires no authentication headers.

**User Flow:**
1. After a successful AI Recommendations result (Section 4, step 8), each recommendation card shows a **"Check Safety Recalls"** button alongside the existing "View Vehicle Photos" button. The recommendation card itself stays compact — it never expands inline.
2. The user clicks "Check Safety Recalls" on a card.
3. The button enters a loading state, and a **"Safety Recalls" modal dialog** opens (overlaying the page, with the recommendation card unchanged behind it) showing a loading message. The modal is scrollable so a long recall list never grows past a usable height.
4. The site calls its own new `/api/recalls` endpoint with that recommendation's make, model, and model-year range; the endpoint queries the official NHTSA Recalls API server-side (once per model year in the range) and returns a normalized, de-duplicated list.
5. On success, the modal displays the matched recalls — or a clear "no recall records found" message if there are none — each one labeled as official NHTSA data and shown as its own **collapsible section, with the affected component as the section's heading**; expanding a section reveals its summary, consequence, remedy, and report date, plus a link to the official NHTSA.gov recall page for more detail. A model-year selector (when the recommendation spans more than one model year) lets the user narrow the list to a specific year without a new lookup.
6. The user can close the modal via a close button, the Escape key, or by clicking outside the dialog; re-opening it for the same card reuses the already-fetched result instead of re-calling the API, unless the previous attempt failed.
7. If the lookup fails, the modal shows a friendly error message with a "Try Again" action; the rest of the card and page remain fully usable.
8. Checking recalls on one card is fully independent of any other card's state and does not require resubmitting the main preference form.

**Requirements:**
- **AI Recommendations schema addition:** alongside the existing `makeModelYear` display string (Section 6), the AI must also return structured `make`, `model`, `modelYearStart`, and `modelYearEnd` fields for each recommendation (e.g., `make: "Honda"`, `model: "CR-V"`, `modelYearStart: 2019`, `modelYearEnd: 2021`), so the recall lookup does not depend on fragile parsing of the free-text display string. This is the only change to the existing AI Recommendations feature — `makeModelYear`'s wording, the rest of the response shape, and every other rule in Section 6 are unchanged.
- **Resilience fallback:** mirroring the existing fallback JSON parsing already used for the AI's response in `api/recommend.js`, if the AI omits the new structured fields for a given recommendation, the app may attempt to parse them from `makeModelYear` using a simple pattern (a leading/trailing 4-digit year or year range, plus the remaining words as make/model). If a recommendation's make/model/year still cannot be determined, that card simply does not show a "Check Safety Recalls" button, rather than showing a button that can never succeed.
- **New serverless function `api/recalls.js`:** accepts `POST { make, model, modelYearStart, modelYearEnd }`; validates inputs server-side (non-empty strings; years are plausible 4-digit numbers; the year range is capped at a maximum span, e.g. 6 years, to bound the number of upstream requests); queries NHTSA's `recallsByVehicle` endpoint once per model year in the capped range; merges the results across years and de-duplicates by `NHTSACampaignNumber`; sorts by report date (most recent first); and caps the response to a reasonable number of recalls (e.g., the 10 most recent) to keep the modal scannable.
- Reuses the same defensive patterns already established in `api/recommend.js`: per-IP rate limiting, a request timeout around each upstream call, and generic, non-leaking error messages in the same `{ "error": "message" }` JSON shape on failure.
- **No new secrets or environment variables are required** — the NHTSA Recalls API does not require an API key.
- The response clearly distinguishes a normal "no recalls found" result (`Count: 0`, still a success) from a genuine lookup failure (network error, timeout, unparseable response), so the frontend can render the correct state.

**Clearly distinguishing official recall data from AI-generated estimates:**
- The Safety Recalls modal is visually and textually distinct from the AI-generated content in the recommendation card behind it (see DESIGN.md Section 14): it carries a persistent **"Official NHTSA Data"** label, and every recall line comes directly from the NHTSA API response — never from the AI model.
- The modal includes a short, persistent note: *"This shows official U.S. government (NHTSA) manufacturer recall campaigns for this make, model, and model-year range. It is not a vehicle history report (like CARFAX) and does not check this specific vehicle's accident, title, or ownership history — always verify a specific vehicle's history and recall status by VIN before buying."*

**States and Tests:**
1. **Idle State** — Before clicking, the card shows the "Check Safety Recalls" button in its default state with no modal open.
2. **Loading State** — After clicking, the button and the open modal show a loading indicator, and the button is disabled/mid-state so a second click can't fire a duplicate request.
3. **Success — Recalls Found** — For a vehicle with open NHTSA recalls (e.g., a 2015 Honda Accord, verified above to return 5 recall records), the modal lists each recall as a collapsible section headed by its component name; expanding one shows its summary, consequence, remedy, and report date, clearly labeled as official NHTSA data.
4. **Success — No Recalls Found** — For a vehicle/model-year combination with zero NHTSA recall records, the modal shows the message **"No NHTSA recall records found for this model year."**, with the same "verify by VIN" note.
5. **Error State** — If the NHTSA API call fails, times out, or returns an unparseable response, the modal shows a friendly error message and a "Try Again" action; the rest of the card and page remain fully usable.
6. **Unparseable Recommendation** — If a recommendation's make/model/year cannot be determined (the AI omitted the structured fields and the fallback parse also fails), that card does not show a "Check Safety Recalls" button at all.
7. **Independent Card State** — Checking recalls on one recommendation card has no effect on the loading/results state of any other card, or on the main form/results area.
8. **Responsive** — The button and the modal (including its scrollable recall list) are fully usable and readable at both desktop and mobile widths, matching Section 3, item 5's Responsive Design requirement.

## 13. Post-Demo Enhancement: Context-Aware AI Chatbot

**Background:** The professor's demo feedback also suggested letting users ask natural-language follow-up questions about their recommendations instead of only reading static cards.

**Scope of this change:** Adds one new section to the page (a chat UI, below the Results area) and one new serverless endpoint. It **reuses the existing OpenRouter provider and configuration** (Sections 6–7; AGENTS.md Section 5) — no new AI provider, no new secrets. It does not change the Car Preference Form or the AI Recommendations feature/schema (beyond the Section 12 addition), and it does not add user accounts or server-side persistence — the chat conversation lives only in the browser tab's memory for the current session, consistent with the existing "no database/accounts" rule (Section 7).

**User Flow:**
1. The **"Ask AI Advisor"** chat section is not shown until the user has at least one successful set of recommendations on screen — consistent with the Results area's existing "nothing shown until success" pattern.
2. Immediately after recommendations render, the chat section appears below the Results area with a short static greeting (no API call) inviting questions about reliability, maintenance costs, performance, or comparisons, plus a few optional one-tap example questions (e.g., "Which car is the most reliable?", "Which car has the lowest maintenance cost?", "Which car is best for daily driving?").
3. The user types a question (or taps an example question) and sends it.
4. While waiting, the chat shows a typing indicator and disables the input/send control to prevent duplicate sends.
5. The AI's reply is appended to the conversation, informed by: the user's current budget, condition, vehicle type, and priorities, and the full current list of recommendations (make/model/year, price range, why it fits, pros/cons, reliability/maintenance notes).
6. The user may continue asking follow-up questions in the same conversation; each request sends the recent conversation history plus the same context so answers stay consistent with what's on screen.
7. If the user edits the form and gets new recommendations, or clicks "Clear Form," the chat section resets: the previous conversation is cleared, and — once new recommendations exist — a fresh greeting appears, since the old conversation's context (the previous recommendations) no longer matches what's on screen.
8. If a message fails to send, the user's typed message is not lost — it remains visible with a failed/error indicator and a "Try Again" action, and the user can keep chatting afterward.

**Requirements:**
- **New serverless function `api/chat.js`:** accepts `POST { message, history, context }`, where `history` is the recent back-and-forth conversation (capped, e.g., the last 10 messages) and `context` is `{ budget, condition, vehicleType, priorities, recommendations }` taken directly from the current page state — no new user input is collected to build this context beyond what the form and recommendations already captured.
- Validates inputs server-side: `message` is a non-empty string under a maximum length (e.g., 500 characters); `history` and `context` are well-formed and size-bounded (oversized payloads are rejected), mirroring the existing `MAX_BODY_LENGTH` guard pattern in `api/recommend.js`.
- Builds a system prompt that: restates the user's budget/condition/vehicle type/priorities and the current recommendations as background context; instructs the AI to answer follow-up questions specifically about reliability, maintenance costs, performance, and comparisons between the given recommendations; instructs the AI to stay within car-buying advice for this session's context and to politely redirect clearly unrelated questions back to car-buying topics; and repeats the existing guardrails from Section 6 (no inventing exact dealership prices/availability, flag uncertainty, simple comparable language).
- **Reuses the existing OpenRouter call pattern** from `api/recommend.js`: the same `OPENROUTER_API_KEY`/`OPENROUTER_MODEL` environment variables, a request timeout, and generic, non-leaking error messages in the same `{ "error": "message" }` JSON shape on failure. **No new environment variables are introduced**, and the API key stays server-side only, exactly as required by AGENTS.md Section 5.
- Reuses the same per-IP rate limiting pattern as `api/recommend.js` (its own counter/window for the chat endpoint, since conversations naturally involve more requests than the one-shot recommendation form).
- The frontend never calls OpenRouter directly; it only calls its own `/api/chat` endpoint, consistent with AGENTS.md Section 5.

**States and Tests:**
1. **Hidden / Pre-Context State** — Before any successful recommendations exist, the chat section is not rendered at all.
2. **Ready State** — Immediately after recommendations render, the chat section appears with a static greeting and example questions, with no API call yet.
3. **Loading State** — After sending a message, a typing indicator shows and the input/send control is disabled until a reply or error arrives.
4. **Success State** — A relevant question (e.g., "Which car is the most reliable?") returns an answer that references the current recommendations/context.
5. **Off-Topic Question** — A question unrelated to car buying (e.g., asking for homework help) receives a polite redirect back to car-buying topics rather than an unrelated answer.
6. **Empty/Invalid Message** — Attempting to send an empty or whitespace-only message is blocked client-side (the send control stays disabled); a message over the length cap is rejected with a clear inline message before sending.
7. **API Error** — If the chat request fails or times out, a friendly inline error appears in the thread with a retry action, the typed message is preserved, and the rest of the page remains usable.
8. **Missing API Configuration** — If the server-side OpenRouter configuration is missing, the chat shows the same generic, non-leaking error pattern as the Recommendations feature (Section 8, item 8).
9. **Context Reset** — Submitting the form again for new recommendations, or clicking "Clear Form," clears the previous chat conversation so old answers can't be mistaken for still describing the on-screen recommendations.
10. **Responsive** — The chat section, message thread, and input/send control are fully usable on both desktop and mobile widths (Section 3, item 5).
