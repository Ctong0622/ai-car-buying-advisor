/* =========================================================
   AI Car Buying Advisor — /api/chat (Vercel serverless function)

   Powers the "Ask AI Advisor" chatbot (PRD.md Section 13 /
   DESIGN.md Section 15). Receives the user's latest chat message plus
   the recent conversation history and the current page context (budget,
   condition, vehicle type, priorities, and the recommendations already
   shown), validates everything server-side, builds a context-aware
   prompt, calls the OpenRouter API, and returns the assistant's reply.

   Reuses the same OpenRouter provider/config and conventions as
   api/recommend.js (env vars, timeout, rate limiting, error shape) —
   no new AI provider and no new environment variables are introduced.

   Required environment variables (server-side only, never exposed
   to the browser):
     OPENROUTER_API_KEY — the class-provided OpenRouter API key
     OPENROUTER_MODEL   — the instructor-authorized model name
   ========================================================= */

'use strict';

/* ---------- Config ---------- */

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const AI_TIMEOUT_MS = 20000;
const AI_MAX_TOKENS = 600;

const MIN_BUDGET = 3000;
const MAX_BUDGET = 1000000;
const MAX_PRIORITIES = 3;

const ALLOWED_CONDITIONS = ['new', 'used', 'either'];
const ALLOWED_VEHICLE_TYPES = ['sedan', 'suv', 'coupe', 'no-preference'];
const ALLOWED_PRIORITIES = ['reliability', 'performance', 'comfort', 'fuel-economy', 'luxury'];
const ALLOWED_HISTORY_ROLES = ['user', 'assistant'];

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

// Best-effort, per-instance rate limiting (see api/recommend.js for the same
// pattern). A separate counter/window from /api/recommend since a chat
// conversation naturally involves more requests than the one-shot form.
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map();

const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_MESSAGES = 10; // only the most recent N are sent to the AI
const MAX_HISTORY_HARD_CAP = 40; // reject obviously-oversized history arrays outright
const MAX_HISTORY_ITEM_LENGTH = 1000;
const MAX_RECOMMENDATIONS = 3;
const MAX_TEXT_FIELD_LENGTH = 400;
const MAX_LIST_ITEMS = 5;
const MAX_LIST_ITEM_LENGTH = 200;
// Generous enough for 10 history turns + up to 3 full recommendations, but
// still bounded so an oversized/abusive payload is rejected outright.
const MAX_BODY_LENGTH = 20000;

/* ---------- Small helpers (mirrors api/recommend.js / api/recalls.js) ---------- */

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

/* ---------- Input validation (PRD.md Section 13) ---------- */

function sanitizeText(value, maxLength) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().slice(0, maxLength);
}

function sanitizeStringArray(value, maxItems, maxItemLength) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxItemLength));
}

function validateMessage(message) {
  if (typeof message !== 'string') {
    return { error: 'Please enter a message.' };
  }
  const trimmed = message.trim();
  if (trimmed.length === 0) {
    return { error: 'Please enter a message.' };
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return { error: 'Message is too long. Please limit it to ' + MAX_MESSAGE_LENGTH + ' characters.' };
  }
  return { value: trimmed };
}

function validateHistory(history) {
  if (history === undefined || history === null) {
    return { value: [] };
  }
  if (!Array.isArray(history)) {
    return { error: 'Conversation history is invalid.' };
  }
  if (history.length > MAX_HISTORY_HARD_CAP) {
    return { error: 'Conversation history is too long.' };
  }

  const cleaned = [];
  for (const item of history) {
    if (!item || typeof item !== 'object') {
      return { error: 'Conversation history is invalid.' };
    }
    if (!ALLOWED_HISTORY_ROLES.includes(item.role)) {
      return { error: 'Conversation history is invalid.' };
    }
    if (typeof item.content !== 'string' || item.content.trim().length === 0) {
      return { error: 'Conversation history is invalid.' };
    }
    cleaned.push({ role: item.role, content: item.content.trim().slice(0, MAX_HISTORY_ITEM_LENGTH) });
  }

  // Only the most recent turns are ever used as context (PRD.md Section 13).
  return { value: cleaned.slice(-MAX_HISTORY_MESSAGES) };
}

function sanitizeRecommendationForContext(rec) {
  if (!rec || typeof rec !== 'object') {
    return null;
  }
  return {
    makeModelYear: sanitizeText(rec.makeModelYear, MAX_TEXT_FIELD_LENGTH),
    priceRange: sanitizeText(rec.priceRange, 100),
    whyItFits: sanitizeText(rec.whyItFits, MAX_TEXT_FIELD_LENGTH),
    pros: sanitizeStringArray(rec.pros, MAX_LIST_ITEMS, MAX_LIST_ITEM_LENGTH),
    cons: sanitizeStringArray(rec.cons, MAX_LIST_ITEMS, MAX_LIST_ITEM_LENGTH),
    reliabilityNote: sanitizeText(rec.reliabilityNote, MAX_TEXT_FIELD_LENGTH),
    maintenanceNote: sanitizeText(rec.maintenanceNote, MAX_TEXT_FIELD_LENGTH)
  };
}

// Context is best-effort: it comes straight from the page's own current
// state (PRD.md Section 13), so unlike the recommend endpoint's input, an
// unrecognized/missing field here degrades gracefully to "unknown" instead
// of rejecting the whole request.
function sanitizeContext(context) {
  if (!context || typeof context !== 'object') {
    return null;
  }

  const budgetNumber = Number(context.budget);
  const budget =
    Number.isFinite(budgetNumber) && budgetNumber >= MIN_BUDGET && budgetNumber <= MAX_BUDGET ? budgetNumber : null;

  const condition = ALLOWED_CONDITIONS.includes(context.condition) ? context.condition : null;
  const vehicleType = ALLOWED_VEHICLE_TYPES.includes(context.vehicleType) ? context.vehicleType : null;

  const priorities = Array.isArray(context.priorities)
    ? context.priorities.filter((p) => ALLOWED_PRIORITIES.includes(p)).slice(0, MAX_PRIORITIES)
    : [];

  const recommendations = Array.isArray(context.recommendations)
    ? context.recommendations
        .slice(0, MAX_RECOMMENDATIONS)
        .map(sanitizeRecommendationForContext)
        .filter(Boolean)
    : [];

  return { budget, condition, vehicleType, priorities, recommendations };
}

function validateInput(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const messageResult = validateMessage(body.message);
  if (messageResult.error) {
    return { error: messageResult.error };
  }

  const historyResult = validateHistory(body.history);
  if (historyResult.error) {
    return { error: historyResult.error };
  }

  return {
    data: {
      message: messageResult.value,
      history: historyResult.value,
      context: sanitizeContext(body.context)
    }
  };
}

/* ---------- Prompt construction ---------- */

function buildContextSummary(context) {
  if (!context) {
    return 'No budget, preference, or recommendation context is currently available for this session.';
  }

  const lines = [];

  if (context.budget) {
    lines.push('Budget: $' + context.budget.toLocaleString('en-US'));
  }
  if (context.condition) {
    lines.push('Condition preference: ' + CONDITION_LABELS[context.condition]);
  }
  if (context.vehicleType) {
    lines.push('Vehicle type preference: ' + VEHICLE_TYPE_LABELS[context.vehicleType]);
  }
  if (context.priorities && context.priorities.length > 0) {
    lines.push('Top priorities: ' + context.priorities.map((p) => PRIORITY_LABELS[p]).join(', '));
  }

  if (context.recommendations && context.recommendations.length > 0) {
    lines.push('');
    lines.push('Current recommendations shown to the user on screen:');
    context.recommendations.forEach((rec, index) => {
      const parts = [(index + 1) + '. ' + (rec.makeModelYear || 'Vehicle recommendation')];
      if (rec.priceRange) {
        parts.push('Estimated price: ' + rec.priceRange);
      }
      if (rec.whyItFits) {
        parts.push('Why it fits: ' + rec.whyItFits);
      }
      if (rec.pros.length > 0) {
        parts.push('Pros: ' + rec.pros.join('; '));
      }
      if (rec.cons.length > 0) {
        parts.push('Cons: ' + rec.cons.join('; '));
      }
      if (rec.reliabilityNote) {
        parts.push('Reliability: ' + rec.reliabilityNote);
      }
      if (rec.maintenanceNote) {
        parts.push('Estimated maintenance: ' + rec.maintenanceNote);
      }
      lines.push(parts.join(' | '));
    });
  } else {
    lines.push('No specific vehicle recommendations are currently available.');
  }

  return lines.join('\n');
}

function buildMessages(input) {
  const systemPrompt = [
    'You are "Ask AI Advisor", a follow-up chat assistant embedded in a car-buying web app. The user already has vehicle recommendations on screen, and you answer their follow-up questions about those specific recommendations.',
    '',
    'Follow these rules:',
    '- Answer using the context below (the user\'s budget, condition, vehicle type, and priorities, plus the current recommendations). Do not invent new vehicles outside the current recommendations unless the user explicitly asks for alternatives.',
    '- Focus on reliability, maintenance costs, performance, and comparisons between the given recommendations, since those are the most common follow-up questions.',
    '- Do not invent exact dealership prices and do not claim a specific vehicle is currently available at a specific dealer — speak only in terms of the estimated ranges already shown in the context.',
    '- Price, reliability, and maintenance information are general estimates, not real-time market data; flag uncertainty where relevant.',
    '- This chat is not an official vehicle safety recall or history check. If asked about recalls or a specific vehicle\'s history, remind the user to use the app\'s "Check Safety Recalls" feature or check by VIN, rather than inventing recall information yourself.',
    '- Use simple, easy-to-compare language suitable for someone unfamiliar with car shopping. Keep answers concise — a few sentences, or a short list when comparing multiple vehicles.',
    '- Stay within car-buying advice for this session\'s context. If the user asks something clearly unrelated to car buying (e.g. homework help, general trivia, or anything outside this app\'s scope), politely decline and redirect them back to questions about their vehicle recommendations.',
    '',
    'Context:',
    buildContextSummary(input.context)
  ].join('\n');

  const messages = [{ role: 'system', content: systemPrompt }];

  input.history.forEach((item) => {
    messages.push({ role: item.role, content: item.content });
  });

  messages.push({ role: 'user', content: input.message });

  return messages;
}

/* ---------- Handler ---------- */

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
        // Disable "thinking"/reasoning tokens where supported (see
        // api/recommend.js for the same reasoning-budget concern).
        reasoning: { enabled: false }
      }),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err && err.name === 'AbortError') {
      return sendError(res, 504, 'The AI advisor took too long to respond. Please try again.');
    }
    console.error('OpenRouter request failed:', err);
    return sendError(res, 502, 'Unable to reach the AI advisor right now. Please try again.');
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
    return sendError(res, 502, 'The AI advisor returned an error. Please try again.');
  }

  let aiData;
  try {
    aiData = await aiResponse.json();
  } catch (err) {
    console.error('Failed to parse OpenRouter response as JSON:', err);
    return sendError(res, 502, 'The AI advisor returned an unexpected response. Please try again.');
  }

  const choice = aiData && aiData.choices && aiData.choices[0];
  const content = choice && choice.message ? choice.message.content : null;
  const reply = normalizeMessageContent(content).trim();

  if (!reply) {
    console.error(
      'Empty AI reply. finish_reason=%s, reasoning_tokens=%s',
      choice && choice.finish_reason,
      aiData && aiData.usage && aiData.usage.completion_tokens_details && aiData.usage.completion_tokens_details.reasoning_tokens
    );
    return sendError(res, 502, 'The AI advisor did not return a response. Please try again.');
  }

  return sendJson(res, 200, { reply: reply });
};
