# AI Car Buying Advisor

## Project Overview

AI Car Buying Advisor is a simple website that helps someone figure out which car to buy. You fill out a short form with your budget, whether you want new or used, what type of vehicle you're looking for, and your top priorities. The site sends that information to an AI model with instructions written specifically for car buying, and you get back up to three personalized vehicle recommendations, each with an explanation of why it fits, pros, cons, a reliability note, and an estimated maintenance cost note.

From there, you can check each recommended vehicle against **official NHTSA safety recall data** for a specific model year, and ask the built-in **"Ask AI Advisor" chatbot** follow-up questions about the recommendations you just got — like which one is most reliable or cheapest to maintain.

This is not a general chatbot wrapper. The form data goes through a server-side function that builds a structured prompt, and the AI is told exactly what to consider (budget, condition, priorities) and how to format its answer. The same is true of the chatbot and the recall lookup: both go through their own server-side endpoints with their own validation, rather than exposing any API directly to the browser.

## Who This Is For

The target user is a college student in the United States who is planning to buy a car but doesn't know much about different models, reliability, or maintenance costs. They usually have a limited budget and don't want to spend hours researching. This project exists to give that person a few solid, easy-to-compare starting points instead of an overwhelming amount of research.

## Live Website

[https://ai-car-buying-advisor.vercel.app/](https://ai-car-buying-advisor.vercel.app/)

## How to Use It

1. Open the website.
2. Enter your budget in USD (between $3,000 and $1,000,000).
3. Pick New, Used, or Either.
4. Pick a vehicle type: Sedan, SUV, Coupe, or No Preference.
5. Pick 1 to 3 priorities (reliability, performance, comfort, fuel economy, luxury).
6. Click "Get Recommendations," or click "Clear Form" if you'd rather reset everything and start over.
7. Read the up to three recommendations that come back, each with why it fits, pros, cons, a reliability note, and a maintenance note.
8. Click "View Vehicle Photos" on any recommendation to open a Google Images search for that car in a new tab.
9. Click "Check Safety Recalls" on any recommendation to open a modal with official NHTSA recall data for that vehicle. If the recommendation covers more than one model year, use the year selector inside the modal to narrow the results to a specific year.
10. Scroll down to the "Ask AI Advisor" section below your recommendations and ask a follow-up question (or tap one of the suggested questions) to get more context on reliability, maintenance, or how the recommendations compare.
11. You can change any of your answers and submit again, or click "Clear Form" to reset everything — including the recall modal and the chatbot conversation — without reloading the page.

## Core Features

1. **Car Preference Form** — collects budget, condition, vehicle type, and up to 3 priorities, with inline validation.
2. **AI Recommendations** — generates up to three personalized vehicle suggestions based on the form inputs.
3. **Car Comparison** — each recommendation includes a "why it fits" explanation, pros, and cons so recommendations are easy to compare.
4. **View Vehicle Photos** — each recommendation card has a button that opens a Google Images search for that exact make/model/year in a new tab, so users can actually see what the car looks like.
5. **Clear Form** — a button next to "Get Recommendations" that resets the budget, condition, vehicle type, and priorities to their defaults and clears any recommendations or errors, without reloading the page.
6. **Helpful Warnings** — a persistent disclaimer reminding users that prices and maintenance costs are AI-generated estimates, not real-time market data, and to verify current prices and vehicle condition before buying.
7. **Vehicle Safety Recalls** — a "Check Safety Recalls" button on each recommendation card opens a modal showing real, official NHTSA recall data (component, summary, consequence, remedy) for that make/model/year, with a year selector when a recommendation spans multiple model years.
8. **Ask AI Advisor Chatbot** — a context-aware chatbot below the recommendations lets users ask follow-up questions (e.g., "Which car is the most reliable?") and get answers informed by their budget, priorities, and the exact recommendations on screen.
9. **Responsive Design** — the layout stays readable and usable on both laptop and phone screens.

## Technologies Used

- **HTML, CSS, JavaScript (no framework)** — the whole frontend is plain, hand-written code with no build step. Keeps the project small and easy to reason about.
- **Vercel serverless functions (Node.js)** — [api/recommend.js](./api/recommend.js), [api/recalls.js](./api/recalls.js), and [api/chat.js](./api/chat.js) all run server-side, so the AI API key never reaches the browser and every external API call is validated before and after it happens.
- **[OpenRouter API](https://openrouter.ai/docs)** — the AI provider used to generate the recommendations and power the "Ask AI Advisor" chatbot, using the class-provided API key and instructor-authorized model.
- **[NHTSA Recalls API](https://api.nhtsa.gov/recalls/recallsByVehicle)** — the free, public, no-API-key-required U.S. government API used to look up official vehicle safety recalls by make/model/model year.
- **Google Fonts (Inter, Space Grotesk)** — Inter for all body/UI text, Space Grotesk reserved for the hero headline and section headings.
- **Vercel** — hosting and deployment for the static frontend and all three serverless functions.
- **Git / GitHub** — version control and project history.

## How the AI Recommendations Work

1. The user submits the form, and the frontend sends the raw inputs as JSON to the site's own `/api/recommend` endpoint — it never calls OpenRouter directly.
2. [api/recommend.js](./api/recommend.js) validates the inputs again on the server (budget range, allowed condition/vehicle type values, 1–3 priorities), since client-side validation can be bypassed.
3. The function builds a structured prompt: a system message that tells the AI exactly how to behave (recommend up to 3 vehicles, weigh the user's budget and priorities, never go over budget, avoid inventing exact dealership prices or availability, respond in strict JSON), plus a user message with the actual budget, condition, vehicle type, and priorities.
4. The function calls the OpenRouter API with that prompt, with a timeout so a slow response doesn't hang the page.
5. The AI's reply is expected to be JSON. The function tries to parse it directly, then falls back to pulling JSON out of a code fence or stray text if needed, and sanitizes every field (trims strings, limits pros/cons to a max length, drops incomplete recommendations) before sending it back to the frontend.
6. If anything fails along the way — the API key is missing, the request times out, the AI returns bad data — the function returns a generic, friendly error message and never leaks internal details like variable names or stack traces.

## How the NHTSA Safety Recalls Feature Works

Each recommendation card has a "Check Safety Recalls" button that opens a modal with **real, official recall data** — this feature does not use AI at all, so nothing here is generated or guessed.

- **Data source:** the [NHTSA Recalls API](https://api.nhtsa.gov/recalls/recallsByVehicle), documented on NHTSA's own [Datasets and APIs](https://www.nhtsa.gov/nhtsa-datasets-and-apis) page. It's free, public, and doesn't require an API key.
- **Example request:** `GET https://api.nhtsa.gov/recalls/recallsByVehicle?make=honda&model=cr-v&modelYear=2019` returns a JSON object like:
  ```json
  {
    "Count": 8,
    "Message": "Results returned successfully",
    "results": [
      {
        "NHTSACampaignNumber": "19V865000",
        "Component": "STRUCTURE:FRAME AND MEMBERS",
        "Summary": "Honda (American Honda Motor Co.) is recalling certain 2019-2020 CR-V vehicles. The rear subframe bolts were improperly manufactured and may loosen...",
        "Consequence": "A separated rear subframe reduces vehicle handling and can suddenly disable the vehicle, increasing the risk of a crash.",
        "Remedy": "Honda will notify owners, and dealers will inspect the rear subframe bolts and retorque them or replace them, as necessary, free of charge...",
        "ReportReceivedDate": "05/12/2019"
      }
    ]
  }
  ```
- [api/recalls.js](./api/recalls.js) takes a recommendation's make, model, and model-year range, validates it server-side, calls the NHTSA API once per model year in that range, then merges, de-duplicates (by campaign number), and sorts the results before sending them to the frontend.
- In the modal, each recall shows up as its own collapsible section headed by the affected **component**, with the summary, consequence, remedy, and a "View on NHTSA.gov" link when expanded. A year selector lets the user narrow results to one specific model year when a recommendation spans several years. Everything is clearly labeled **"Official NHTSA Data,"** so it's never confused with the AI-generated recommendation text above it.
- If a model year has no open recalls, the modal says "No NHTSA recall records found for this model year." instead of leaving the modal blank or implying the vehicle is recall-free forever.
- **Important distinction:** this is model-level recall data, not a vehicle history report. It tells you whether *that make, model, and model year* has any open manufacturer recall campaigns — it does **not** check any specific vehicle's VIN, so it can't confirm whether a particular car you're looking at is actually affected or whether a recall has already been repaired. The modal repeats this as a persistent note, and recommends checking a specific vehicle's VIN (e.g., through NHTSA's own VIN lookup or a service like CARFAX) before buying.

## How the Ask AI Advisor Chatbot Works

"Ask AI Advisor" is a follow-up chatbot that appears below the recommendations once they've loaded, so users can ask in-context questions instead of just reading static cards.

- **Contextual by design:** every message sent to [api/chat.js](./api/chat.js) includes the user's budget, condition, vehicle type, and priorities, plus the full list of recommendations currently on screen (make/model/year, price range, why it fits, pros/cons, reliability and maintenance notes). The AI is instructed to answer using that context rather than inventing new vehicles or prices.
- **Multi-turn conversations:** the chat keeps the recent back-and-forth (up to the last 10 messages) and sends it along with each new message, so follow-up questions like "what about the second one?" still make sense.
- **Suggested questions:** three one-tap chips — "Which car is the most reliable?", "Which car has the lowest maintenance cost?", and "Which car is best for daily driving?" — populate and send a question for users who aren't sure what to ask.
- **Conversation reset:** the chat clears itself (and the section hides again) whenever the user clicks "Clear Form" or submits the form for a new set of recommendations, so an old conversation can never be mistaken for describing whatever is currently on screen.
- **Security:** just like `api/recommend.js`, the OpenRouter API key and model name live only in server-side environment variables. The frontend only ever calls the site's own `/api/chat` endpoint, never OpenRouter directly, and every fetch call checks `response.ok` and is wrapped in a try/catch so network failures show a friendly message instead of breaking the page.
- **Clearly AI-generated:** a disclaimer inside the chat section reminds users that chatbot answers are AI-generated estimates, not verified NHTSA recall data, and points them back to "Check Safety Recalls" for official recall information.

## What I Learned

This was my first time connecting a frontend to an AI model through a server-side function, so most of the learning was in that plumbing:

- How to keep an API key out of the browser entirely by only ever calling the AI provider from a serverless function, never from client-side JS.
- That AI models don't always follow instructions exactly — I had to add fallback JSON parsing (code fences, stray text around the JSON) because the model's responses weren't always perfectly clean.
- That you can't just assume the AI will interpret a prompt the way you intended. My first prompt just said to recommend vehicles "within budget," and the AI leaned toward recommending things far under budget instead of using the full amount when it made sense. I had to go back and make the instructions more specific (see the reflection section below).
- That reasoning-capable models can burn through a token budget on internal reasoning and return an empty answer, which meant adding logging and a reasoning-disable flag to catch and prevent that failure mode.
- How much server-side validation matters even when the frontend already validates — the server is the real guard since requests can bypass the browser.

## Tests

I manually tested the deployed site at [https://ai-car-buying-advisor.vercel.app/](https://ai-car-buying-advisor.vercel.app/) on December 6, 2026, against the 8 states defined in [PROPOSAL.md](./PROPOSAL.md). I also tested the View Vehicle Photos and Clear Form buttons on the deployed site on December 7, 2026. On December 9, 2026, I did one final full round of manual testing on the deployed site in a Chrome Incognito window, covering AI recommendations, View Vehicle Photos, NHTSA Safety Recalls with real recall data and the year selector, the Ask AI Advisor chatbot including multi-turn conversations, Clear Form and conversation reset, and form validation (invalid budget, missing priority, and the maximum of three priorities) — all of which passed.

| # | State | Result |
|---|---|---|
| 1 | Empty State — open the site with no input, form shows with no recommendations | ✅ Pass |
| 2 | Loading State — submit valid preferences, loading indicator shows and button is disabled | ✅ Pass |
| 3 | Success State — $30,000 budget, used SUV, reliability + comfort returns up to 3 recommendations | ✅ Pass |
| 4 | Invalid Budget — negative number, zero, or non-numeric text is rejected with a clear message | ✅ Pass |
| 5 | Missing Preferences — empty budget or zero priorities is blocked with a validation message | ✅ Pass |
| 6 | API Error — AI service unavailable/fails shows a friendly error and allows retry | ✅ Pass (tested in an isolated local environment, December 7, 2026) |
| 7 | Long AI Response — a longer response with several priorities stays readable and doesn't break the layout | ✅ Pass |
| 8 | Missing API Configuration — missing API key produces a generic, non-leaking error | ✅ Pass (tested in an isolated local environment, December 7, 2026) |
| 9 | Maximum Priorities — trying to select a 4th priority is blocked so at most 3 stay selected | ✅ Pass |
| 10 | View Vehicle Photos — clicking the button on a recommendation card opens a Google Images search for that vehicle in a new tab | ✅ Pass |
| 11 | Clear Form — clicking the button resets budget, condition, vehicle type, and priorities to their defaults, closes the recall modal, resets the Ask AI Advisor conversation, and clears recommendations/errors, without reloading the page | ✅ Pass |

Tests #6 and #8 couldn't be done safely on the live production site without breaking it for real users, so I tested them locally instead. I ran the actual, unmodified `api/recommend.js` function in an isolated local environment — once with an invalid API key (to trigger a real API error from OpenRouter) and once with no API key or model set at all (to simulate missing configuration). The production API key and Vercel settings were never touched. In both cases, the website showed a friendly, generic error message, kept everything the user had already entered in the form, let the user try again right away, and never exposed any internal details like the API key, model name, or raw error messages.

### NHTSA Safety Recalls Tests

**Production:** On December 9, 2026, I did a final full round of manual testing on the deployed site in a Chrome Incognito window — opened "Check Safety Recalls" on a recommendation card, confirmed the modal loaded real NHTSA recall data for a real vehicle, and used the year selector to narrow the results to a specific model year. ✅ Pass

**Local development testing (not on production):** The remaining edge cases — invalid make/model/year input, the "No NHTSA recall records found for this model year." empty state, closing the modal via the close button, Escape key, and outside click, and the layout at mobile widths — were tested locally during development against the real, live NHTSA API rather than on the production site.

### Ask AI Advisor Chatbot Tests

**Production:** On December 9, 2026, I did a final full round of manual testing on the deployed site in a Chrome Incognito window — sent a message to "Ask AI Advisor" and got back a real AI-generated reply, asked a follow-up question to confirm the conversation keeps context across turns, and confirmed the conversation resets when clicking "Clear Form." ✅ Pass

**Local development testing (not on production):** My local environment has no OpenRouter API key configured, so input validation, rate limiting, and the "missing API configuration" error path were tested directly against the real, unmodified `api/chat.js` function locally rather than on production, the same way tests #6 and #8 above were. The suggested-question chips, the "Try Again" retry action, and the character limit were also exercised locally during development.

## Post-Demo Improvements Based on Professor Feedback

After presenting the first version of this project (the Car Preference Form plus AI Recommendations), my professor suggested two improvements during the demo: give users a way to check real vehicle safety information instead of relying only on AI-generated notes, and let users ask natural-language follow-up questions about their recommendations instead of only reading static cards.

- **External vehicle safety data API:** I added the NHTSA Safety Recalls feature, which checks each recommendation's make/model/year range against the official NHTSA Recalls API — no AI involved, no API key required. See "How the NHTSA Safety Recalls Feature Works" above.
  - [Document post-demo improvements based on professor feedback](https://github.com/Ctong0622/ai-car-buying-advisor/commit/10f599360b70331bbd513db7200bcfa47fab8e09) — wrote both features' requirements into PRD.md and DESIGN.md first.
  - [Implement NHTSA safety recalls API with responsive modal](https://github.com/Ctong0622/ai-car-buying-advisor/commit/4245fec51531bc56d79d4045810c08ded496bbe3) — built and shipped the feature.
- **Interactive AI chatbot:** I added "Ask AI Advisor," a context-aware chatbot that lets users ask follow-up questions about their specific recommendations instead of only reading the static cards. See "How the Ask AI Advisor Chatbot Works" above.
  - [Implement contextual AI chatbot based on professor feedback](https://github.com/Ctong0622/ai-car-buying-advisor/commit/e3a3b5abf576544a52b23fd28972c9de09c87f37) — built and shipped the feature.

Both features reuse the same patterns as the original AI Recommendations feature — server-side validation, request timeouts, and generic, non-leaking error messages — rather than introducing new ones, so the project's security and error-handling approach stayed consistent as it grew.

## User Test

My friend Larry Liu tested the deployed website. His feedback was very positive overall, and he didn't run into any major issues.

His one suggestion was to add photos of the recommended vehicles, so users could better recognize and understand the different car models being suggested. Based on that feedback, I added a "View Vehicle Photos" button to each recommendation card, which opens a Google Images search for that recommended vehicle in a new tab.

See the commit here: [Add vehicle photo links based on user testing feedback](https://github.com/Ctong0622/ai-car-buying-advisor/commit/2fad7525b3a3897ce46707af74789d5d1ef3b6e6)

## AI Output I Didn't Accept As-Is

One example: my original AI prompt just told the model to recommend vehicles that fit the user's budget, without saying how close to that budget it should aim. In practice, the AI tended to recommend vehicles well under the stated budget, probably because the system prompt describes the target user as a "budget-conscious college student," so the model assumed the goal was always to spend as little as possible.

That's not what I wanted. A user who enters a $30,000 budget expects recommendations that use close to the full amount when it makes sense, not only cheap options. So I didn't accept that output as-is — I rewrote the prompt to explicitly tell the AI to treat the budget as both a spending limit and a guide to the vehicle segment, to generally favor vehicles priced between 70–100% of the budget when good options exist, and to only recommend something cheaper when it's a clearly better match for the user's priorities (and to explain why in that case). I also added a rule that it should never recommend anything over the stated budget.

See the commit here: [Improve budget matching and recommendation quality](https://github.com/Ctong0622/ai-car-buying-advisor/commit/a92277b13f1f7453ede4e7d793438b347d6deb12)
