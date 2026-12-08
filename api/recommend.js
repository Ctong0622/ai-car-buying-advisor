/* =========================================================
   AI Car Buying Advisor — /api/recommend (Vercel serverless function)

   Receives the user's form inputs, validates them server-side,
   builds a structured prompt, calls the OpenRouter API, validates
   the AI's JSON response, and returns a normalized recommendations
   array that matches what js/main.js expects to render.

   Required environment variables (server-side only, never exposed
   to the browser):
     OPENROUTER_API_KEY — the class-provided OpenRouter API key
     OPENROUTER_MODEL   — the instructor-authorized model name
   ========================================================= */

'use strict';

/* ---------- Config ---------- */

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const AI_TIMEOUT_MS = 20000;
// Some authorized models (e.g. deepseek-v4.1-flash) default to high-effort
// reasoning, which consumes tokens from this same budget before producing
// any visible answer. Reasoning is explicitly disabled below, but the
// budget is kept generous as a safety margin for models/providers that
// still emit some reasoning tokens.
const AI_MAX_TOKENS = 2000;

const MIN_BUDGET = 3000;
const MAX_BUDGET = 1000000;
const MAX_PRIORITIES = 3;

const ALLOWED_CONDITIONS = ['new', 'used', 'either'];
const ALLOWED_VEHICLE_TYPES = ['sedan', 'suv', 'coupe', 'no-preference'];
const ALLOWED_PRIORITIES = ['reliability', 'performance', 'comfort', 'fuel-economy', 'luxury'];

const PRIORITY_LABELS = {
  reliability: 'Reliability',
  performance: 'Performance',
  comfort: 'Comfort',
  'fuel-economy': 'Fuel economy',
  luxury: 'Luxury'
};

const CONDITION_LABELS = {
  new: 'New vehicles only',
  used: 'Used vehicles only',
  either: 'Open to either new or used vehicles'
};

const VEHICLE_TYPE_LABELS = {
  sedan: 'Sedan',
  suv: 'SUV',
  coupe: 'Coupe',
  'no-preference': 'No specific vehicle type preference'
};

// Best-effort, per-instance rate limiting. Serverless functions can run on
// multiple instances, so this does not guarantee a hard global limit, but it
// meaningfully slows down abusive clients hitting the same warm instance,
// alongside the request-size and max_tokens limits below.
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX_REQUESTS = 10;
const rateLimitStore = new Map();

const MAX_BODY_LENGTH = 2000; // generous for this small, enum-based payload

/* ---------- Small helpers ---------- */

function sendError(res, status, message) {
  res.status(status).json({ error: message });
}

function sendJson(res, status, payload) {
  res.status(status).json(payload);
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(ip, { count: 1, windowStart: now });
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

function readJsonBody(req) {
  // Vercel's Node.js runtime parses JSON bodies into req.body automatically
  // when Content-Type is application/json, but fall back to manual parsing
  // in case it arrives as a raw string.
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim().length > 0) {
    return JSON.parse(req.body);
  }
  return null;
}

/* ---------- Input validation (mirrors PRD.md Section 5) ---------- */

function validateInput(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const { budget, condition, vehicleType, priorities } = body;

  const budgetNumber = Number(budget);
  if (typeof budget !== 'number' && typeof budget !== 'string') {
    return { error: 'Please enter a valid budget amount.' };
  }
  if (Number.isNaN(budgetNumber) || !Number.isFinite(budgetNumber)) {
    return { error: 'Please enter a valid budget amount.' };
  }
  if (budgetNumber < MIN_BUDGET || budgetNumber > MAX_BUDGET) {
    return { error: 'Budget must be between $' + MIN_BUDGET.toLocaleString('en-US') + ' and $' + MAX_BUDGET.toLocaleString('en-US') + '.' };
  }

  if (typeof condition !== 'string' || !ALLOWED_CONDITIONS.includes(condition)) {
    return { error: 'Please select a valid condition (New, Used, or Either).' };
  }

  if (typeof vehicleType !== 'string' || !ALLOWED_VEHICLE_TYPES.includes(vehicleType)) {
    return { error: 'Please select a valid vehicle type.' };
  }

  if (!Array.isArray(priorities) || priorities.length < 1 || priorities.length > MAX_PRIORITIES) {
    return { error: 'Please select between 1 and 3 priorities.' };
  }

  const uniquePriorities = Array.from(new Set(priorities));
  if (uniquePriorities.length !== priorities.length) {
    return { error: 'Duplicate priorities are not allowed.' };
  }

  for (const priority of priorities) {
    if (typeof priority !== 'string' || !ALLOWED_PRIORITIES.includes(priority)) {
      return { error: 'Please select valid priorities.' };
    }
  }

  return {
    data: {
      budget: budgetNumber,
      condition: condition,
      vehicleType: vehicleType,
      priorities: priorities
    }
  };
}

/* ---------- Prompt construction ---------- */

function buildMessages(input) {
  const prioritiesText = input.priorities.map((p) => PRIORITY_LABELS[p]).join(', ');

  const systemPrompt = [
    'You are an AI car-buying advisor embedded in a web application for a budget-conscious college student in the United States.',
    'Generate personalized vehicle recommendations strictly based on the information provided by the user.',
    '',
    'Follow these rules:',
    '- Recommend up to three vehicles that realistically fit the user\'s budget and preferences.',
    '- Consider both new and used vehicles depending on the user\'s condition preference.',
    '- Weight your explanation and pros/cons toward the user\'s selected priorities.',
    '- Treat the user\'s budget as both a maximum spending limit and a guide to the vehicle segment they expect (e.g. economy vs. premium). Do not automatically assume every user wants to minimize spending just because the target persona is a college student — some users want to spend close to their full budget.',
    '- As a general guide, prioritize vehicles with an estimated price between 70% and 100% of the stated budget when suitable options exist for the user\'s condition, vehicle type, and priorities.',
    '- It is fine, and sometimes the better answer, to recommend a noticeably less expensive vehicle when it is a clearly stronger match for the user\'s selected priorities — if you do this, briefly explain why in whyItFits.',
    '- For higher budgets, consider newer model years, higher trim levels, premium brands, and performance-oriented models when appropriate for the user\'s priorities.',
    '- Never recommend a vehicle whose estimated price range exceeds the user\'s stated budget.',
    '- Do not invent exact dealership prices and do not claim a specific vehicle is currently available at a specific dealer. All prices must be presented as estimated ranges.',
    '- Price, reliability, and maintenance information must be general estimates, not real-time market data, since prices fluctuate, especially for used vehicles. However, the app already labels these fields as AI-generated estimates in its own interface, so do NOT include the words "estimate", "estimated", or "approximately" inside the priceRange or maintenanceNote values themselves — just give the plain range or figure (for example priceRange: "$18,000-$22,000", not "Estimated $18,000-$22,000").',
    '- Use simple, easy-to-compare language suitable for someone unfamiliar with car shopping.',
    '- Alongside makeModelYear, also return structured make, model, modelYearStart, and modelYearEnd fields so the app can look up official safety recalls without parsing your free-text string. make/model should be the plain manufacturer and model name (e.g. make: "Honda", model: "CR-V" — no year, no trim). modelYearStart and modelYearEnd are 4-digit numbers representing the recommended model-year range and must be consistent with the year(s) stated in makeModelYear (equal to each other if you are recommending a single model year).',
    '- Respond with ONLY valid JSON (no markdown, no code fences, no commentary) matching exactly this shape:',
    '{"recommendations":[{"makeModelYear":string,"make":string,"model":string,"modelYearStart":number,"modelYearEnd":number,"priceRange":string,"whyItFits":string,"pros":[string,...],"cons":[string,...],"reliabilityNote":string,"maintenanceNote":string}]}',
    '- Include at least 1 and at most 3 items in the recommendations array.',
    '- Each pros and cons array should contain 2 to 3 short items.'
  ].join('\n');

  const userPrompt = [
    'Budget: $' + input.budget.toLocaleString('en-US'),
    'Condition preference: ' + CONDITION_LABELS[input.condition],
    'Vehicle type preference: ' + VEHICLE_TYPE_LABELS[input.vehicleType],
    'Top priorities: ' + prioritiesText,
    '',
    'Please recommend up to three vehicles following the system instructions.'
  ].join('\n');

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ];
}

/* ---------- AI response parsing & validation ---------- */

function normalizeMessageContent(content) {
  // Most providers return a plain string, but some return an array of
  // content parts (e.g. [{ type: 'text', text: '...' }]) — join any text
  // parts into a single string so parsing below can treat it uniformly.
  if (typeof content === 'string') {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part.text === 'string' ? part.text : ''))
      .join('');
  }
  return '';
}

function extractJsonFromContent(rawContent) {
  const content = normalizeMessageContent(rawContent).trim();
  if (content.length === 0) {
    return null;
  }

  try {
    return JSON.parse(content);
  } catch (_) {
    // Fall through and try to pull JSON out of a possible code fence.
  }

  const fenceMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    try {
      return JSON.parse(fenceMatch[1]);
    } catch (_) {
      // Fall through to the balanced-braces fallback below.
    }
  }

  // Last resort: the model may have added stray text before/after the JSON
  // object. Try parsing the substring between the first "{" and the last "}".
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(content.slice(start, end + 1));
    } catch (_) {
      return null;
    }
  }

  return null;
}

function sanitizeStringArray(value, maxItems) {
  if (!Array.isArray(value)) {
    return null;
  }
  const cleaned = value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
  return cleaned.length > 0 ? cleaned : null;
}

// The frontend already prefixes these fields with its own "Estimated..."
// label (see js/main.js), so strip any redundant leading "estimated"/
// "approx." wording the model adds despite the prompt instructions, to
// avoid wording like "Estimated price: Estimated $55,000-$85,000".
function stripRedundantEstimatePrefix(value) {
  return value.replace(/^(estimated|approx\.?|approximately)\s*:?\s*/i, '').trim();
}

/* ---------- Vehicle identity (make/model/model-year range) resolution ----------
   PRD.md Section 12: the AI is asked to return structured make/model/
   modelYearStart/modelYearEnd fields alongside makeModelYear so the Safety
   Recalls lookup (api/recalls.js) doesn't depend on fragile text parsing. If
   the model omits/garbles those fields, fall back to parsing them out of
   makeModelYear with a simple pattern. If identity still can't be
   determined, the recommendation simply won't get a "Check Safety Recalls"
   button on the frontend (no fabricated make/model/year is ever returned). */

const CURRENT_YEAR = new Date().getFullYear();

function isPlausibleModelYear(year) {
  return Number.isInteger(year) && year >= 1980 && year <= CURRENT_YEAR + 2;
}

function splitMakeModel(rest) {
  const words = rest.trim().split(/\s+/).filter(Boolean);
  if (words.length < 2) {
    return null;
  }
  return { make: words[0], model: words.slice(1).join(' ') };
}

// Parses patterns like "2019-2021 Honda CR-V" or "Honda CR-V 2019-2021"
// (also accepts en/em dashes and a single year with no range).
function parseVehicleIdentityFromText(makeModelYear) {
  if (!makeModelYear) {
    return null;
  }
  const text = makeModelYear.trim();

  const leading = text.match(/^(\d{4})(?:\s*[-\u2013\u2014]\s*(\d{4}))?\s+(.+)$/);
  if (leading) {
    const split = splitMakeModel(leading[3]);
    if (split) {
      return {
        make: split.make,
        model: split.model,
        modelYearStart: parseInt(leading[1], 10),
        modelYearEnd: leading[2] ? parseInt(leading[2], 10) : parseInt(leading[1], 10)
      };
    }
  }

  const trailing = text.match(/^(.+?)\s+(\d{4})(?:\s*[-\u2013\u2014]\s*(\d{4}))?$/);
  if (trailing) {
    const split = splitMakeModel(trailing[1]);
    if (split) {
      return {
        make: split.make,
        model: split.model,
        modelYearStart: parseInt(trailing[2], 10),
        modelYearEnd: trailing[3] ? parseInt(trailing[3], 10) : parseInt(trailing[2], 10)
      };
    }
  }

  return null;
}

function resolveVehicleIdentity(rec, makeModelYear) {
  const make = typeof rec.make === 'string' ? rec.make.trim() : '';
  const model = typeof rec.model === 'string' ? rec.model.trim() : '';
  const startRaw = typeof rec.modelYearStart === 'number' ? rec.modelYearStart : parseInt(rec.modelYearStart, 10);
  const endRaw = typeof rec.modelYearEnd === 'number' ? rec.modelYearEnd : parseInt(rec.modelYearEnd, 10);

  if (make && model && isPlausibleModelYear(startRaw) && isPlausibleModelYear(endRaw)) {
    return {
      make: make,
      model: model,
      modelYearStart: Math.min(startRaw, endRaw),
      modelYearEnd: Math.max(startRaw, endRaw)
    };
  }

  const fallback = parseVehicleIdentityFromText(makeModelYear);
  if (fallback && isPlausibleModelYear(fallback.modelYearStart) && isPlausibleModelYear(fallback.modelYearEnd)) {
    return {
      make: fallback.make,
      model: fallback.model,
      modelYearStart: Math.min(fallback.modelYearStart, fallback.modelYearEnd),
      modelYearEnd: Math.max(fallback.modelYearStart, fallback.modelYearEnd)
    };
  }

  return null;
}

function sanitizeRecommendation(rec) {
  if (!rec || typeof rec !== 'object') {
    return null;
  }

  const makeModelYear = typeof rec.makeModelYear === 'string' ? rec.makeModelYear.trim() : '';
  const priceRange = typeof rec.priceRange === 'string' ? stripRedundantEstimatePrefix(rec.priceRange) : '';
  const whyItFits = typeof rec.whyItFits === 'string' ? rec.whyItFits.trim() : '';
  const pros = sanitizeStringArray(rec.pros, 3);
  const cons = sanitizeStringArray(rec.cons, 3);

  // These four fields are the minimum needed for a useful, comparable card.
  if (!makeModelYear || !priceRange || !whyItFits || !pros || !cons) {
    return null;
  }

  const reliabilityNote = typeof rec.reliabilityNote === 'string' ? rec.reliabilityNote.trim() : '';
  const maintenanceNote = typeof rec.maintenanceNote === 'string' ? stripRedundantEstimatePrefix(rec.maintenanceNote) : '';

  // Safety Recalls (PRD.md Section 12): null here means the frontend won't
  // render a "Check Safety Recalls" button for this card rather than showing
  // one that can never succeed.
  const vehicleIdentity = resolveVehicleIdentity(rec, makeModelYear);

  return {
    makeModelYear: makeModelYear,
    make: vehicleIdentity ? vehicleIdentity.make : null,
    model: vehicleIdentity ? vehicleIdentity.model : null,
    modelYearStart: vehicleIdentity ? vehicleIdentity.modelYearStart : null,
    modelYearEnd: vehicleIdentity ? vehicleIdentity.modelYearEnd : null,
    priceRange: priceRange,
    whyItFits: whyItFits,
    pros: pros,
    cons: cons,
    reliabilityNote: reliabilityNote,
    maintenanceNote: maintenanceNote
  };
}

function sanitizeRecommendations(parsed) {
  const rawList = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed && parsed.recommendations)
      ? parsed.recommendations
      : null;

  if (!rawList) {
    return null;
  }

  const valid = rawList
    .map(sanitizeRecommendation)
    .filter((rec) => rec !== null)
    .slice(0, 3);

  return valid.length > 0 ? valid : null;
}

/* ---------- Main handler ---------- */

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendError(res, 405, 'Method not allowed.');
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return sendError(res, 429, 'Too many requests. Please wait a few minutes and try again.');
  }

  let body;
  try {
    const rawLength = typeof req.body === 'string' ? req.body.length : JSON.stringify(req.body || {}).length;
    if (rawLength > MAX_BODY_LENGTH) {
      return sendError(res, 400, 'Request payload is too large.');
    }
    body = readJsonBody(req);
  } catch (_) {
    return sendError(res, 400, 'Request body must be valid JSON.');
  }

  const validation = validateInput(body);
  if (validation.error) {
    return sendError(res, 400, validation.error);
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    // Never reveal which variable is missing or any other config detail.
    console.error('Missing OpenRouter configuration: OPENROUTER_API_KEY or OPENROUTER_MODEL is not set.');
    return sendError(res, 500, 'Service is temporarily unavailable. Please try again later.');
  }

  const messages = buildMessages(validation.data);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  let aiResponse;
  try {
    aiResponse = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
        'X-Title': 'AI Car Buying Advisor'
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: 0.6,
        max_tokens: AI_MAX_TOKENS,
        response_format: { type: 'json_object' },
        // Disable "thinking"/reasoning tokens where supported. Without this,
        // reasoning-capable models can spend the entire max_tokens budget on
        // internal reasoning and return an empty final answer.
        reasoning: { enabled: false }
      }),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err && err.name === 'AbortError') {
      return sendError(res, 504, 'The AI service took too long to respond. Please try again.');
    }
    console.error('OpenRouter request failed:', err);
    return sendError(res, 502, 'Unable to reach the AI service right now. Please try again.');
  }
  clearTimeout(timeoutId);

  if (!aiResponse.ok) {
    let detail = '';
    try {
      detail = await aiResponse.text();
    } catch (_) {
      detail = '';
    }
    console.error('OpenRouter returned an error status:', aiResponse.status, detail);
    return sendError(res, 502, 'The AI service returned an error. Please try again.');
  }

  let aiData;
  try {
    aiData = await aiResponse.json();
  } catch (err) {
    console.error('Failed to parse OpenRouter response as JSON:', err);
    return sendError(res, 502, 'The AI service returned an unexpected response. Please try again.');
  }

  const choice = aiData && aiData.choices && aiData.choices[0];
  const content = choice && choice.message ? choice.message.content : null;
  const normalizedContent = normalizeMessageContent(content);

  const parsedContent = extractJsonFromContent(content);
  if (!parsedContent) {
    // Diagnostic logging only (server-side, no secrets): this is the most
    // common failure mode for reasoning-capable models, where the model
    // spends its whole token budget on internal reasoning and returns an
    // empty/truncated final answer. finish_reason "length" plus a 0-length
    // content is the telltale sign.
    console.error(
      'Could not parse AI content as JSON. finish_reason=%s, reasoning_tokens=%s, contentLength=%s, contentPreview=%s',
      choice && choice.finish_reason,
      aiData && aiData.usage && aiData.usage.completion_tokens_details && aiData.usage.completion_tokens_details.reasoning_tokens,
      normalizedContent.length,
      JSON.stringify(normalizedContent.slice(0, 300))
    );
    return sendError(res, 502, 'The AI returned an unexpected response. Please try again.');
  }

  const recommendations = sanitizeRecommendations(parsedContent);
  if (!recommendations) {
    console.error('AI response did not contain valid recommendations:', JSON.stringify(parsedContent).slice(0, 500));
    return sendError(res, 502, 'The AI did not return any valid recommendations. Please try again.');
  }

  return sendJson(res, 200, { recommendations: recommendations });
};
