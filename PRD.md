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
- VIN lookup / vehicle history reports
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
