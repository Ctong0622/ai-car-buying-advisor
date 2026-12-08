/* =========================================================
   AI Car Buying Advisor — /api/recalls (Vercel serverless function)

   Receives a recommendation's make/model/model-year range, validates it
   server-side, queries the official NHTSA Recalls API
   (https://api.nhtsa.gov/recalls/recallsByVehicle) once per model year in
   the range, merges + de-duplicates the results, and returns a normalized
   list the frontend can render.

   This is NOT a VIN lookup or a vehicle history report — it only surfaces
   official U.S. government manufacturer recall campaigns for a make/model/
   model-year range. No API key or environment variables are required.
   See PRD.md Section 12 and DESIGN.md Section 14.
   ========================================================= */

'use strict';

/* ---------- Config ---------- */

const NHTSA_RECALLS_URL = 'https://api.nhtsa.gov/recalls/recallsByVehicle';
const UPSTREAM_TIMEOUT_MS = 8000;
const MAX_YEAR_SPAN = 6; // bounds the number of upstream requests per lookup
const MAX_RECALLS_RETURNED = 10;
const CURRENT_YEAR = new Date().getFullYear();
const MIN_MODEL_YEAR = 1980;
const MAX_MODEL_YEAR = CURRENT_YEAR + 2;

// Best-effort, per-instance rate limiting — same pattern as api/recommend.js.
// This endpoint has no AI cost, but still bounds abuse of the upstream NHTSA
// API (each lookup can fan out into up to MAX_YEAR_SPAN requests).
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX_REQUESTS = 30;
const rateLimitStore = new Map();

const MAX_BODY_LENGTH = 1000; // generous for this small payload

/* ---------- Small helpers (mirrors api/recommend.js) ---------- */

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
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim().length > 0) {
    return JSON.parse(req.body);
  }
  return null;
}

/* ---------- Input validation ---------- */

function isPlausibleModelYear(year) {
  return Number.isInteger(year) && year >= MIN_MODEL_YEAR && year <= MAX_MODEL_YEAR;
}

function validateInput(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const make = typeof body.make === 'string' ? body.make.trim() : '';
  const model = typeof body.model === 'string' ? body.model.trim() : '';
  const modelYearStart = Number.isInteger(body.modelYearStart) ? body.modelYearStart : parseInt(body.modelYearStart, 10);
  const modelYearEnd = Number.isInteger(body.modelYearEnd) ? body.modelYearEnd : parseInt(body.modelYearEnd, 10);

  if (!make || make.length > 60) {
    return { error: 'A valid vehicle make is required.' };
  }
  if (!model || model.length > 60) {
    return { error: 'A valid vehicle model is required.' };
  }
  if (!isPlausibleModelYear(modelYearStart) || !isPlausibleModelYear(modelYearEnd)) {
    return { error: 'A valid model year range is required.' };
  }

  const startYear = Math.min(modelYearStart, modelYearEnd);
  const endYear = Math.max(modelYearStart, modelYearEnd);

  if (endYear - startYear + 1 > MAX_YEAR_SPAN) {
    return { error: 'Model year range is too wide to look up.' };
  }

  return { data: { make: make, model: model, modelYearStart: startYear, modelYearEnd: endYear } };
}

/* ---------- NHTSA upstream calls ---------- */

// NHTSA's recallsByVehicle endpoint always returns this { Count, results }
// shape — including on HTTP 400 for a nonsense make/model or a missing
// modelYear (verified live: see PRD.md Section 12). The backend therefore
// treats any response that parses into this shape as a valid "N recalls"
// result regardless of HTTP status, and only treats network failures,
// timeouts, or unparseable bodies as real errors.
async function fetchRecallsForYear(make, model, year) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const url = NHTSA_RECALLS_URL + '?' + new URLSearchParams({
      make: make,
      model: model,
      modelYear: String(year)
    }).toString();

    const response = await fetch(url, { signal: controller.signal });

    let data;
    try {
      data = await response.json();
    } catch (_) {
      return { ok: false };
    }

    if (data && typeof data.Count === 'number' && Array.isArray(data.results)) {
      return { ok: true, results: data.results, year: year };
    }
    return { ok: false };
  } catch (_) {
    return { ok: false };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Report dates arrive as "DD/MM/YYYY" (verified live against real NHTSA
// responses — e.g. "29/01/2019" has a day value that cannot be a month,
// confirming day-first ordering). Returns a UTC timestamp for sorting, or 0
// if the date is missing/unparseable (sorts last).
function parseNhtsaDate(dateStr) {
  if (typeof dateStr !== 'string') {
    return 0;
  }
  const parts = dateStr.split('/');
  if (parts.length !== 3) {
    return 0;
  }
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!day || !month || !year) {
    return 0;
  }
  return Date.UTC(year, month - 1, day);
}

// Reformats to an unambiguous, locale-neutral display string (e.g.
// "Jan 29, 2019") so US users don't misread NHTSA's day-first date as
// month-first.
function formatDisplayDate(timestampMs) {
  if (!timestampMs) {
    return '';
  }
  return new Date(timestampMs).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  });
}

function normalizeRecall(raw, matchedYears) {
  return {
    campaignNumber: typeof raw.NHTSACampaignNumber === 'string' ? raw.NHTSACampaignNumber : '',
    component: typeof raw.Component === 'string' ? raw.Component : '',
    summary: typeof raw.Summary === 'string' ? raw.Summary : '',
    consequence: typeof raw.Consequence === 'string' ? raw.Consequence : '',
    remedy: typeof raw.Remedy === 'string' ? raw.Remedy : '',
    manufacturer: typeof raw.Manufacturer === 'string' ? raw.Manufacturer : '',
    reportDate: formatDisplayDate(parseNhtsaDate(raw.ReportReceivedDate)),
    // Sorted ascending so the frontend's year selector can check inclusion
    // without re-deriving it; also used to break sort ties deterministically.
    matchedYears: Array.from(matchedYears).sort(function (a, b) {
      return a - b;
    })
  };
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

  const { make, model, modelYearStart, modelYearEnd } = validation.data;

  const years = [];
  for (let year = modelYearStart; year <= modelYearEnd; year += 1) {
    years.push(year);
  }

  let settled;
  try {
    settled = await Promise.all(years.map((year) => fetchRecallsForYear(make, model, year)));
  } catch (err) {
    console.error('Unexpected error querying NHTSA recalls:', err);
    return sendError(res, 502, 'Unable to check safety recalls right now. Please try again.');
  }

  const successes = settled.filter((s) => s.ok);
  if (successes.length === 0) {
    // Every per-year lookup failed (network error, timeout, or unparseable
    // response) — this is a genuine failure, not a "zero recalls" result.
    console.error('All NHTSA recall lookups failed for', make, model, modelYearStart, '-', modelYearEnd);
    return sendError(res, 502, 'Unable to check safety recalls right now. Please try again.');
  }

  // Merge across years and de-duplicate by campaign number, tracking which
  // requested model year(s) each recall applies to so the frontend can offer
  // a "specific model year" filter without re-fetching.
  const merged = new Map();
  successes.forEach((s) => {
    s.results.forEach((raw) => {
      const key = (typeof raw.NHTSACampaignNumber === 'string' && raw.NHTSACampaignNumber) || JSON.stringify(raw);
      if (!merged.has(key)) {
        merged.set(key, { raw: raw, years: new Set() });
      }
      merged.get(key).years.add(s.year);
    });
  });

  // Sort by the original raw (ambiguous DD/MM/YYYY) date before normalizing,
  // since normalizeRecall() only exposes an unambiguous display string.
  const sortedEntries = Array.from(merged.values()).sort(
    (a, b) => parseNhtsaDate(b.raw.ReportReceivedDate) - parseNhtsaDate(a.raw.ReportReceivedDate)
  );
  const sortedRecalls = sortedEntries.map((entry) => normalizeRecall(entry.raw, entry.years));

  const totalMatchCount = sortedRecalls.length;
  const recalls = sortedRecalls.slice(0, MAX_RECALLS_RETURNED);

  return sendJson(res, 200, {
    count: totalMatchCount,
    recalls: recalls,
    years: years
  });
};
