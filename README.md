# AI Car Buying Advisor

## Project Overview

AI Car Buying Advisor is a simple website that helps someone figure out which car to buy. You fill out a short form with your budget, whether you want new or used, what type of vehicle you're looking for, and your top priorities. The site sends that information to an AI model with instructions written specifically for car buying, and you get back up to three personalized vehicle recommendations, each with an explanation of why it fits, pros, cons, a reliability note, and an estimated maintenance cost note.

This is not a general chatbot wrapper. The form data goes through a server-side function that builds a structured prompt, and the AI is told exactly what to consider (budget, condition, priorities) and how to format its answer.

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
9. You can change any of your answers and submit again, or click "Clear Form" to reset, without reloading the page.

## Core Features

1. **Car Preference Form** — collects budget, condition, vehicle type, and up to 3 priorities, with inline validation.
2. **AI Recommendations** — generates up to three personalized vehicle suggestions based on the form inputs.
3. **Car Comparison** — each recommendation includes a "why it fits" explanation, pros, and cons so recommendations are easy to compare.
4. **View Vehicle Photos** — each recommendation card has a button that opens a Google Images search for that exact make/model/year in a new tab, so users can actually see what the car looks like.
5. **Clear Form** — a button next to "Get Recommendations" that resets the budget, condition, vehicle type, and priorities to their defaults and clears any recommendations or errors, without reloading the page.
6. **Helpful Warnings** — a persistent disclaimer reminding users that prices and maintenance costs are AI-generated estimates, not real-time market data, and to verify current prices and vehicle condition before buying.
7. **Responsive Design** — the layout stays readable and usable on both laptop and phone screens.

## Technologies Used

- **HTML, CSS, JavaScript (no framework)** — the whole frontend is plain, hand-written code with no build step. Keeps the project small and easy to reason about.
- **Vercel serverless functions (Node.js)** — [api/recommend.js](./api/recommend.js) runs server-side, so the AI API key never reaches the browser.
- **[OpenRouter API](https://openrouter.ai/docs)** — the AI provider used to generate the recommendations, using the class-provided API key and instructor-authorized model.
- **Google Fonts (Inter, Space Grotesk)** — Inter for all body/UI text, Space Grotesk reserved for the hero headline and section headings.
- **Vercel** — hosting and deployment for both the static frontend and the serverless function.
- **Git / GitHub** — version control and project history.

## How the AI Feature Works

1. The user submits the form, and the frontend sends the raw inputs as JSON to the site's own `/api/recommend` endpoint — it never calls OpenRouter directly.
2. [api/recommend.js](./api/recommend.js) validates the inputs again on the server (budget range, allowed condition/vehicle type values, 1–3 priorities), since client-side validation can be bypassed.
3. The function builds a structured prompt: a system message that tells the AI exactly how to behave (recommend up to 3 vehicles, weigh the user's budget and priorities, never go over budget, avoid inventing exact dealership prices or availability, respond in strict JSON), plus a user message with the actual budget, condition, vehicle type, and priorities.
4. The function calls the OpenRouter API with that prompt, with a timeout so a slow response doesn't hang the page.
5. The AI's reply is expected to be JSON. The function tries to parse it directly, then falls back to pulling JSON out of a code fence or stray text if needed, and sanitizes every field (trims strings, limits pros/cons to a max length, drops incomplete recommendations) before sending it back to the frontend.
6. If anything fails along the way — the API key is missing, the request times out, the AI returns bad data — the function returns a generic, friendly error message and never leaks internal details like variable names or stack traces.

## What I Learned

This was my first time connecting a frontend to an AI model through a server-side function, so most of the learning was in that plumbing:

- How to keep an API key out of the browser entirely by only ever calling the AI provider from a serverless function, never from client-side JS.
- That AI models don't always follow instructions exactly — I had to add fallback JSON parsing (code fences, stray text around the JSON) because the model's responses weren't always perfectly clean.
- That you can't just assume the AI will interpret a prompt the way you intended. My first prompt just said to recommend vehicles "within budget," and the AI leaned toward recommending things far under budget instead of using the full amount when it made sense. I had to go back and make the instructions more specific (see the reflection section below).
- That reasoning-capable models can burn through a token budget on internal reasoning and return an empty answer, which meant adding logging and a reasoning-disable flag to catch and prevent that failure mode.
- How much server-side validation matters even when the frontend already validates — the server is the real guard since requests can bypass the browser.

## Tests

I manually tested the deployed site at [https://ai-car-buying-advisor.vercel.app/](https://ai-car-buying-advisor.vercel.app/) on December 6, 2026, against the 8 states defined in [PROPOSAL.md](./PROPOSAL.md). I also tested the View Vehicle Photos and Clear Form buttons on the deployed site on December 7, 2026.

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
| 9 | View Vehicle Photos — clicking the button on a recommendation card opens a Google Images search for that vehicle in a new tab | ✅ Pass |
| 10 | Clear Form — clicking the button resets budget, condition, vehicle type, and priorities to their defaults and clears recommendations/errors, without reloading the page | ✅ Pass |

Tests #6 and #8 couldn't be done safely on the live production site without breaking it for real users, so I tested them locally instead. I ran the actual, unmodified `api/recommend.js` function in an isolated local environment — once with an invalid API key (to trigger a real API error from OpenRouter) and once with no API key or model set at all (to simulate missing configuration). The production API key and Vercel settings were never touched. In both cases, the website showed a friendly, generic error message, kept everything the user had already entered in the form, let the user try again right away, and never exposed any internal details like the API key, model name, or raw error messages.

## User Test

My friend Larry Liu tested the deployed website. His feedback was very positive overall, and he didn't run into any major issues.

His one suggestion was to add photos of the recommended vehicles, so users could better recognize and understand the different car models being suggested. Based on that feedback, I added a "View Vehicle Photos" button to each recommendation card, which opens a Google Images search for that recommended vehicle in a new tab.

See the commit here: [Add vehicle photo links based on user testing feedback](https://github.com/Ctong0622/ai-car-buying-advisor/commit/2fad7525b3a3897ce46707af74789d5d1ef3b6e6)

## AI Output I Didn't Accept As-Is

One example: my original AI prompt just told the model to recommend vehicles that fit the user's budget, without saying how close to that budget it should aim. In practice, the AI tended to recommend vehicles well under the stated budget, probably because the system prompt describes the target user as a "budget-conscious college student," so the model assumed the goal was always to spend as little as possible.

That's not what I wanted. A user who enters a $30,000 budget expects recommendations that use close to the full amount when it makes sense, not only cheap options. So I didn't accept that output as-is — I rewrote the prompt to explicitly tell the AI to treat the budget as both a spending limit and a guide to the vehicle segment, to generally favor vehicles priced between 70–100% of the budget when good options exist, and to only recommend something cheaper when it's a clearly better match for the user's priorities (and to explain why in that case). I also added a rule that it should never recommend anything over the stated budget.

See the commit here: [Improve budget matching and recommendation quality](https://github.com/Ctong0622/ai-car-buying-advisor/commit/a92277b13f1f7453ede4e7d793438b347d6deb12)
