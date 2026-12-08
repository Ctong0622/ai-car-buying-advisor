/* =========================================================
   AI Car Buying Advisor — Frontend logic
   Handles form validation, priority limit enforcement,
   loading/error states, and rendering of recommendations.

   This calls POST /api/recommend (api/recommend.js), which validates
   the payload server-side, queries the AI model, and returns
   { recommendations: [...] } or { error: "message" } on failure.
   ========================================================= */

(function () {
  'use strict';

  var MIN_BUDGET = 3000;
  var MAX_BUDGET = 1000000;
  var MAX_PRIORITIES = 3;

  var form = document.getElementById('preference-form');
  var budgetInput = document.getElementById('budget');
  var budgetError = document.getElementById('budget-error');
  var budgetPreview = document.getElementById('budget-preview');
  var prioritiesError = document.getElementById('priorities-error');
  var priorityInputs = Array.prototype.slice.call(document.querySelectorAll('.priority-input'));
  var submitBtn = document.getElementById('submit-btn');
  var clearBtn = document.getElementById('clear-btn');
  var formBanner = document.getElementById('form-banner');
  var formBannerMessage = document.getElementById('form-banner-message');
  var loadingIndicator = document.getElementById('loading-indicator');
  var recommendationsGrid = document.getElementById('recommendations-grid');
  var heroCta = document.getElementById('hero-cta');

  var CHAT_MAX_MESSAGE_LENGTH = 500;
  var CHAT_MAX_HISTORY = 10;

  var chatSection = document.getElementById('chatbot-section');
  var chatChips = document.getElementById('chat-chips');
  var chatThread = document.getElementById('chat-thread');
  var chatForm = document.getElementById('chat-form');
  var chatInput = document.getElementById('chat-input');
  var chatSendBtn = document.getElementById('chat-send-btn');
  var chatCharCount = document.getElementById('chat-char-count');

  /* ---------- Helpers ---------- */

  function getCheckedPriorities() {
    return priorityInputs.filter(function (input) {
      return input.checked;
    });
  }

  function getRadioValue(name) {
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }

  function setFieldError(errorEl, message) {
    errorEl.textContent = message || '';
  }

  function clearFieldError(errorEl) {
    errorEl.textContent = '';
  }

  function showFormBanner(message) {
    formBannerMessage.textContent = message;
    formBanner.hidden = false;
  }

  function hideFormBanner() {
    formBanner.hidden = true;
    formBannerMessage.textContent = '';
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle('is-loading', isLoading);
    if (clearBtn) {
      clearBtn.disabled = isLoading;
    }
    loadingIndicator.hidden = !isLoading;
    if (isLoading) {
      recommendationsGrid.innerHTML = '';
    }
  }

  function clearRecommendations() {
    recommendationsGrid.innerHTML = '';
  }

  /* ---------- Budget live preview (read-only visual echo, no new data) ---------- */

  function updateBudgetPreview() {
    var raw = budgetInput.value.trim();
    var value = Number(raw);

    if (raw === '' || Number.isNaN(value)) {
      budgetPreview.textContent = '\u00a0';
      return;
    }

    budgetPreview.textContent = '\u2248 $' + value.toLocaleString('en-US');
  }

  if (budgetPreview) {
    budgetInput.addEventListener('input', updateBudgetPreview);
    updateBudgetPreview();
  }

  /* ---------- Hero CTA: scroll to form and focus the budget field ---------- */

  if (heroCta) {
    heroCta.addEventListener('click', function () {
      var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.setTimeout(function () {
        budgetInput.focus();
      }, prefersReducedMotion ? 0 : 450);
    });
  }

  /* ---------- Priority selection (max 3, block the 4th) ---------- */

  priorityInputs.forEach(function (input) {
    input.addEventListener('click', function (event) {
      // Native checkboxes already reflect their NEW checked state by the time
      // a click handler runs (the toggle is part of the click's default
      // "pre-activation" step). So if this click just checked the box and
      // that pushes the total past the limit, cancel the click and force
      // the box back to unchecked.
      if (input.checked && getCheckedPriorities().length > MAX_PRIORITIES) {
        event.preventDefault();
        input.checked = false;
        setFieldError(prioritiesError, 'You can select up to 3 priorities. Remove one to add another.');

        var card = input.nextElementSibling;
        if (card) {
          card.classList.remove('is-blocked');
          // Force reflow so the shake animation can replay on repeated attempts.
          void card.offsetWidth;
          card.classList.add('is-blocked');
        }
        return;
      }

      clearFieldError(prioritiesError);
    });
  });

  /* ---------- Validation ---------- */

  function validateBudget() {
    var raw = budgetInput.value.trim();
    var value = Number(raw);

    if (raw === '' || Number.isNaN(value)) {
      setFieldError(budgetError, 'Please enter a valid budget amount.');
      budgetInput.classList.add('has-error');
      return { valid: false };
    }

    if (value < MIN_BUDGET || value > MAX_BUDGET) {
      setFieldError(
        budgetError,
        'Budget must be between $' + MIN_BUDGET.toLocaleString() + ' and $' + MAX_BUDGET.toLocaleString() + '.'
      );
      budgetInput.classList.add('has-error');
      return { valid: false };
    }

    clearFieldError(budgetError);
    budgetInput.classList.remove('has-error');
    return { valid: true, value: value };
  }

  function validatePriorities() {
    var selected = getCheckedPriorities().map(function (input) {
      return input.value;
    });

    if (selected.length < 1) {
      setFieldError(prioritiesError, 'Please select at least 1 priority.');
      return { valid: false };
    }

    if (selected.length > MAX_PRIORITIES) {
      // Defensive check only — the UI already blocks a 4th selection.
      setFieldError(prioritiesError, 'Please select up to 3 priorities.');
      return { valid: false };
    }

    clearFieldError(prioritiesError);
    return { valid: true, value: selected };
  }

  function validateForm() {
    var budgetResult = validateBudget();
    var prioritiesResult = validatePriorities();

    var valid = budgetResult.valid && prioritiesResult.valid;

    if (!valid) {
      return { valid: false };
    }

    return {
      valid: true,
      payload: {
        budget: budgetResult.value,
        condition: getRadioValue('condition'),
        vehicleType: getRadioValue('vehicleType'),
        priorities: prioritiesResult.value
      }
    };
  }

  /* ---------- API call (ready for later; no backend yet) ---------- */

  function requestRecommendations(payload) {
    return fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) {
        return response
          .json()
          .catch(function () {
            return null;
          })
          .then(function (data) {
            var message = (data && data.error) || 'Something went wrong. Please try again.';
            throw new Error(message);
          });
      }
      return response.json();
    });
  }

  // Calls the new /api/recalls endpoint (see api/recalls.js) with a
  // recommendation's make/model/model-year range. Returns the normalized
  // { count, recalls, years } payload on success. Never fabricates recall
  // data: any network failure, non-OK response, or unparseable body is
  // surfaced as a thrown Error for the caller to render as an error state.
  async function requestRecalls(payload) {
    var response;
    try {
      response = await fetch('/api/recalls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (networkError) {
      throw new Error('Unable to reach the safety recalls service. Please check your connection and try again.');
    }

    var data = null;
    try {
      data = await response.json();
    } catch (parseError) {
      data = null;
    }

    if (!response.ok) {
      throw new Error((data && data.error) || 'Unable to check safety recalls right now. Please try again.');
    }

    if (!data || !Array.isArray(data.recalls)) {
      throw new Error('The safety recalls service returned an unexpected response. Please try again.');
    }

    return data;
  }

  // Calls the new /api/chat endpoint (see api/chat.js) with the user's
  // latest message plus the recent conversation history and current page
  // context. Returns the normalized { reply } payload on success. The
  // OpenRouter API key never touches the browser — this only ever calls the
  // app's own serverless endpoint.
  async function requestChatReply(payload) {
    var response;
    try {
      response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (networkError) {
      throw new Error('Unable to reach the AI advisor. Please check your connection and try again.');
    }

    var data = null;
    try {
      data = await response.json();
    } catch (parseError) {
      data = null;
    }

    if (!response.ok) {
      throw new Error((data && data.error) || 'Something went wrong. Please try again.');
    }

    if (!data || typeof data.reply !== 'string' || data.reply.trim().length === 0) {
      throw new Error('The AI advisor returned an unexpected response. Please try again.');
    }

    return data;
  }

  /* ---------- Rendering recommendations ---------- */

  function iconMarkup(type) {
    if (type === 'pro') {
      return (
        '<svg class="icon-pro" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
      );
    }
    return (
      '<svg class="icon-con" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/>' +
      '<line x1="6" y1="6" x2="18" y2="18"/></svg>'
    );
  }

  function buildList(items, iconType) {
    var list = document.createElement('ul');
    list.className = 'rec-list';
    (items || []).forEach(function (text) {
      var li = document.createElement('li');
      li.innerHTML = iconMarkup(iconType) + '<span></span>';
      li.querySelector('span').textContent = text;
      list.appendChild(li);
    });
    return list;
  }

  var SHIELD_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" /></svg>';

  var WRENCH_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M14.7 6.3a4 4 0 0 0-5.6 4.6L3 17l4 4 6.1-6.1a4 4 0 0 0 4.6-5.6l-2.5 2.5-2-2 2.5-2.5z" /></svg>';

  var CAMERA_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />' +
    '<circle cx="12" cy="13.5" r="3.2" /></svg>';

  // Triangular alert glyph for the "Check Safety Recalls" button — original
  // line art, tinted via CSS with --color-warning (DESIGN.md Section 14).
  var ALERT_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3.5L21 19.5H3L12 3.5z" />' +
    '<line x1="12" y1="9.5" x2="12" y2="14" />' +
    '<circle cx="12" cy="16.8" r="0.6" fill="currentColor" stroke="none" /></svg>';

  // Same warning glyph already used in the form's request-level error banner
  // (index.html #form-banner), reused here so the recalls error state shares
  // the identical visual language (DESIGN.md Section 10/14).
  var WARNING_ICON =
    '<svg class="form-banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9" />' +
    '<line x1="12" y1="8" x2="12" y2="13" />' +
    '<line x1="12" y1="16" x2="12.01" y2="16" /></svg>';

  // "X" close glyph for the Safety Recalls modal header.
  var CLOSE_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<line x1="5" y1="5" x2="19" y2="19" /><line x1="19" y1="5" x2="5" y2="19" /></svg>';

  // Small reuse of the site's header logomark glyph, prefixed to each AI
  // chat bubble (DESIGN.md Section 15).
  var CHAT_LOGOMARK_ICON =
    '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="1.25" y="1.25" width="29.5" height="29.5" rx="8" stroke="currentColor" stroke-width="1.5" />' +
    '<line x1="8" y1="22" x2="18" y2="10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />' +
    '<line x1="12" y1="22" x2="19" y2="14" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />' +
    '<line x1="16" y1="22" x2="20" y2="18" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" /></svg>';

  var RECALLS_DISCLAIMER_TEXT =
    'This shows official U.S. government (NHTSA) manufacturer recall campaigns for this make, model, and ' +
    'model-year range. It is not a vehicle history report (like CARFAX) and does not check this specific ' +
    "vehicle's accident, title, or ownership history \u2014 always verify a specific vehicle's history and " +
    'recall status by VIN before buying.';

  // Builds a "View Vehicle Photos" link that opens a Google Images search for
  // the recommended vehicle in a new tab. This only constructs a URL the
  // browser already knows how to open — no new API calls or dependencies.
  function buildVehiclePhotosLink(makeModelYear) {
    var link = document.createElement('a');
    link.className = 'rec-photos-btn';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.href = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(makeModelYear);
    link.innerHTML = CAMERA_ICON + '<span>View Vehicle Photos</span>';
    link.setAttribute('aria-label', 'View photos of ' + makeModelYear + ' (opens in a new tab)');
    return link;
  }

  /* ---------- Safety Recalls (PRD.md Section 12 / DESIGN.md Section 14) ----------
     A single shared modal <dialog> (created lazily below) is reused by every
     recommendation card's "Check Safety Recalls" button, so the card itself
     always stays compact — recall content renders in the modal, never inline
     in the card. Each card still keeps its own idle/loading/success/error
     state, fetched data, and selected model year in its own closure, so
     checking recalls on one card never affects any other card. Official
     NHTSA data is only ever rendered from a real API response — nothing
     here is AI-generated or fabricated on failure. */

  function buildYearRangeLabel(start, end) {
    return start === end ? String(start) : start + '\u2013' + end;
  }

  // Lazily creates the single shared Safety Recalls modal and exposes a
  // small API for opening it on behalf of a given card (by index) and for
  // checking which card is currently "active" so an in-flight fetch from a
  // card that's no longer showing never writes into the wrong content.
  function createRecallsModal() {
    var dialog = null;
    var titleEl = null;
    var bodyEl = null;
    var activeIndex = null;
    var lastTriggerButton = null;

    function ensureCreated() {
      if (dialog) {
        return;
      }

      dialog = document.createElement('dialog');
      dialog.className = 'recalls-modal';
      dialog.setAttribute('aria-labelledby', 'recalls-modal-title');
      dialog.innerHTML =
        '<div class="recalls-modal-header">' +
        '<h3 class="recalls-modal-title" id="recalls-modal-title"></h3>' +
        '<button type="button" class="recalls-modal-close" aria-label="Close safety recalls">' +
        CLOSE_ICON + '</button></div>' +
        '<div class="recalls-modal-body"></div>';
      document.body.appendChild(dialog);

      titleEl = dialog.querySelector('.recalls-modal-title');
      bodyEl = dialog.querySelector('.recalls-modal-body');

      dialog.querySelector('.recalls-modal-close').addEventListener('click', function () {
        dialog.close();
      });

      // Clicking the dimmed backdrop closes the modal: a native click on
      // ::backdrop reports the <dialog> element itself as the event target,
      // so this also covers any click that isn't on a child element.
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) {
          dialog.close();
        }
      });

      // The Escape key already triggers the dialog's native close behavior;
      // on close (by close button, Escape, or backdrop click), return focus
      // to whichever button opened it.
      dialog.addEventListener('close', function () {
        activeIndex = null;
        if (lastTriggerButton) {
          lastTriggerButton.focus();
        }
      });
    }

    function open(index, triggerButton, titleText) {
      ensureCreated();
      activeIndex = index;
      lastTriggerButton = triggerButton;
      titleEl.textContent = titleText;
      bodyEl.innerHTML = '';
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    }

    function isActive(index) {
      return activeIndex === index;
    }

    function getBody() {
      return bodyEl;
    }

    return { open: open, isActive: isActive, getBody: getBody };
  }

  var recallsModal = createRecallsModal();

  function buildSafetyRecallsControl(rec, index) {
    // No button at all if the recommendation's make/model/year range
    // couldn't be determined (PRD.md Section 12, "Unparseable Recommendation").
    if (!rec.make || !rec.model || !rec.modelYearStart || !rec.modelYearEnd) {
      return null;
    }

    var state = {
      status: 'idle', // idle | loading | success | error
      data: null, // { count, recalls, years } from the last successful fetch
      errorMessage: '',
      selectedYear: 'all'
    };

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'rec-recalls-btn';
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML =
      ALERT_ICON + '<span class="btn-spinner" aria-hidden="true"></span>' +
      '<span class="rec-recalls-btn-label">Check Safety Recalls</span>';

    function appendDisclaimer(container) {
      var disclaimer = document.createElement('p');
      disclaimer.className = 'recalls-disclaimer';
      disclaimer.textContent = RECALLS_DISCLAIMER_TEXT;
      container.appendChild(disclaimer);
    }

    function getFilteredRecalls() {
      var recalls = (state.data && state.data.recalls) || [];
      if (state.selectedYear === 'all') {
        return recalls;
      }
      var year = Number(state.selectedYear);
      return recalls.filter(function (recall) {
        return Array.isArray(recall.matchedYears) && recall.matchedYears.indexOf(year) !== -1;
      });
    }

    function buildYearSelect() {
      var wrap = document.createElement('div');
      wrap.className = 'recalls-year-select-wrap';

      var selectId = 'recalls-year-' + index;
      var label = document.createElement('label');
      label.className = 'recalls-year-label';
      label.setAttribute('for', selectId);
      label.textContent = 'Model year';
      wrap.appendChild(label);

      var select = document.createElement('select');
      select.className = 'recalls-year-select';
      select.id = selectId;

      var allOption = document.createElement('option');
      allOption.value = 'all';
      allOption.textContent = 'All years (' + buildYearRangeLabel(rec.modelYearStart, rec.modelYearEnd) + ')';
      select.appendChild(allOption);

      for (var year = rec.modelYearStart; year <= rec.modelYearEnd; year++) {
        var option = document.createElement('option');
        option.value = String(year);
        option.textContent = String(year);
        select.appendChild(option);
      }

      select.value = state.selectedYear;
      select.addEventListener('change', function () {
        state.selectedYear = select.value;
        renderModalBody();
      });

      wrap.appendChild(select);
      return wrap;
    }

    // Each recall renders as a collapsible <details>/<summary> section
    // headed by its affected component (DESIGN.md Section 14), so a modal
    // with many recalls stays scannable. Starts collapsed.
    function buildRecallEntry(recall) {
      var entry = document.createElement('details');
      entry.className = 'recall-entry';

      var summary = document.createElement('summary');
      summary.className = 'recall-entry-summary';
      summary.textContent = recall.component || 'Recall details';
      entry.appendChild(summary);

      var content = document.createElement('div');
      content.className = 'recall-entry-content';

      if (recall.summary) {
        var summaryText = document.createElement('p');
        summaryText.className = 'recall-entry-text';
        summaryText.textContent = recall.summary;
        content.appendChild(summaryText);
      }

      if (recall.consequence) {
        var consequence = document.createElement('p');
        consequence.className = 'recall-entry-text';
        consequence.textContent = 'Consequence: ' + recall.consequence;
        content.appendChild(consequence);
      }

      if (recall.remedy) {
        var remedy = document.createElement('p');
        remedy.className = 'recall-entry-text';
        remedy.textContent = 'Remedy: ' + recall.remedy;
        content.appendChild(remedy);
      }

      var meta = document.createElement('p');
      meta.className = 'recall-entry-meta';
      var metaParts = [];
      if (recall.campaignNumber) {
        metaParts.push('NHTSA Campaign ' + recall.campaignNumber);
      }
      if (recall.reportDate) {
        metaParts.push('Reported ' + recall.reportDate);
      }
      meta.textContent = metaParts.join(' \u00b7 ');

      if (recall.campaignNumber) {
        var link = document.createElement('a');
        link.className = 'recall-entry-link';
        link.href = 'https://www.nhtsa.gov/recalls?nhtsaId=' + encodeURIComponent(recall.campaignNumber);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'View on NHTSA.gov';
        meta.appendChild(document.createTextNode(' \u00b7 '));
        meta.appendChild(link);
      }

      content.appendChild(meta);
      entry.appendChild(content);
      return entry;
    }

    function renderModalBody() {
      // Another card's button may have opened (and the user may have
      // closed) the modal since this fetch started; only touch the DOM if
      // this card is still the one the modal is showing.
      if (!recallsModal.isActive(index)) {
        return;
      }

      var body = recallsModal.getBody();
      body.innerHTML = '';

      var badge = document.createElement('span');
      badge.className = 'recalls-badge';
      badge.textContent = 'Official NHTSA Data';
      body.appendChild(badge);

      if (state.status === 'loading') {
        var loadingStatus = document.createElement('p');
        loadingStatus.className = 'recalls-status';
        loadingStatus.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Checking NHTSA recalls\u2026</span>';
        body.appendChild(loadingStatus);

        var skeleton = document.createElement('div');
        skeleton.className = 'recalls-skeleton';
        skeleton.setAttribute('aria-hidden', 'true');
        skeleton.innerHTML =
          '<div class="skeleton-line skeleton-line--text"></div><div class="skeleton-line skeleton-line--text short"></div>';
        body.appendChild(skeleton);
        return;
      }

      if (state.status === 'error') {
        var errorBanner = document.createElement('div');
        errorBanner.className = 'form-banner recalls-error-banner';
        errorBanner.setAttribute('role', 'alert');
        errorBanner.innerHTML = WARNING_ICON + '<span></span>';
        errorBanner.querySelector('span').textContent =
          state.errorMessage || 'Unable to check safety recalls right now. Please try again.';
        body.appendChild(errorBanner);

        var retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'recalls-retry-btn';
        retryBtn.textContent = 'Try Again';
        retryBtn.addEventListener('click', fetchRecalls);
        body.appendChild(retryBtn);

        appendDisclaimer(body);
        return;
      }

      if (state.status === 'success') {
        if (rec.modelYearStart !== rec.modelYearEnd) {
          body.appendChild(buildYearSelect());
        }

        var filtered = getFilteredRecalls();

        if (filtered.length === 0) {
          var emptyMsg = document.createElement('p');
          emptyMsg.className = 'recalls-empty';
          emptyMsg.textContent = 'No NHTSA recall records found for this model year.';
          body.appendChild(emptyMsg);
        } else {
          // The truncation note only makes sense when viewing the full
          // range, since the backend already caps the *merged* list before
          // the per-year filter above ever runs.
          var isTruncated = state.selectedYear === 'all' && state.data.count > state.data.recalls.length;
          var summaryLine = document.createElement('p');
          summaryLine.className = 'recalls-status';
          summaryLine.textContent =
            filtered.length + (filtered.length === 1 ? ' open recall found' : ' open recalls found') +
            (isTruncated ? ' (showing the ' + state.data.recalls.length + ' most recent of ' + state.data.count + ')' : '') +
            '.';
          body.appendChild(summaryLine);

          var list = document.createElement('div');
          list.className = 'recalls-list';
          filtered.forEach(function (recall) {
            list.appendChild(buildRecallEntry(recall));
          });
          body.appendChild(list);
        }

        appendDisclaimer(body);
      }
    }

    function fetchRecalls() {
      state.status = 'loading';
      button.disabled = true;
      button.classList.add('is-loading');
      renderModalBody();

      requestRecalls({
        make: rec.make,
        model: rec.model,
        modelYearStart: rec.modelYearStart,
        modelYearEnd: rec.modelYearEnd
      })
        .then(function (data) {
          state.status = 'success';
          state.data = data;
          state.selectedYear = 'all';
        })
        .catch(function (error) {
          state.status = 'error';
          state.errorMessage = error.message || 'Unable to check safety recalls right now. Please try again.';
        })
        .finally(function () {
          button.disabled = false;
          button.classList.remove('is-loading');
          renderModalBody();
        });
    }

    button.addEventListener('click', function () {
      recallsModal.open(index, button, rec.makeModelYear + ' \u2014 Safety Recalls');
      renderModalBody();

      // Reuse the cached result when re-opening unless the previous attempt
      // failed (PRD.md Section 12, step 6).
      if (state.status === 'idle' || state.status === 'error') {
        fetchRecalls();
      }
    });

    return button;
  }

  function buildRecommendationCard(rec, index) {
    var card = document.createElement('article');
    card.className = 'rec-card';

    var tag = document.createElement('p');
    tag.className = 'rec-tag';
    tag.textContent = 'Recommendation ' + (index + 1);
    card.appendChild(tag);

    var title = document.createElement('h3');
    title.className = 'rec-title';
    title.textContent = rec.makeModelYear || 'Vehicle recommendation';
    card.appendChild(title);

    if (rec.priceRange) {
      var price = document.createElement('p');
      price.className = 'rec-price';
      price.textContent = 'Estimated price: ' + rec.priceRange;
      card.appendChild(price);
    }

    if (rec.whyItFits) {
      var why = document.createElement('p');
      why.className = 'rec-why';
      why.textContent = rec.whyItFits;
      card.appendChild(why);
    }

    var prosCons = document.createElement('div');
    prosCons.className = 'rec-pros-cons';

    var prosCol = document.createElement('div');
    prosCol.className = 'rec-pros';
    prosCol.innerHTML = '<h4>Pros</h4>';
    prosCol.appendChild(buildList(rec.pros, 'pro'));

    var consCol = document.createElement('div');
    consCol.className = 'rec-cons';
    consCol.innerHTML = '<h4>Cons</h4>';
    consCol.appendChild(buildList(rec.cons, 'con'));

    prosCons.appendChild(prosCol);
    prosCons.appendChild(consCol);
    card.appendChild(prosCons);

    if (rec.reliabilityNote || rec.maintenanceNote) {
      var footer = document.createElement('div');
      footer.className = 'rec-footer';

      if (rec.reliabilityNote) {
        var reliability = document.createElement('p');
        reliability.className = 'rec-note';
        reliability.innerHTML = SHIELD_ICON + '<span></span>';
        reliability.querySelector('span').textContent = 'Reliability: ' + rec.reliabilityNote;
        footer.appendChild(reliability);
      }

      if (rec.maintenanceNote) {
        var maintenance = document.createElement('p');
        maintenance.className = 'rec-note';
        maintenance.innerHTML = WRENCH_ICON + '<span></span>';
        maintenance.querySelector('span').textContent = 'Estimated maintenance: ' + rec.maintenanceNote;
        footer.appendChild(maintenance);
      }

      card.appendChild(footer);
    }

    var safetyRecallsBtn = buildSafetyRecallsControl(rec, index);

    if (rec.makeModelYear || safetyRecallsBtn) {
      var buttonsRow = document.createElement('div');
      buttonsRow.className = 'rec-buttons-row';

      if (rec.makeModelYear) {
        buttonsRow.appendChild(buildVehiclePhotosLink(rec.makeModelYear));
      }
      if (safetyRecallsBtn) {
        buttonsRow.appendChild(safetyRecallsBtn);
      }

      card.appendChild(buttonsRow);
    }

    return card;
  }

  function renderRecommendations(recommendations) {
    recommendationsGrid.innerHTML = '';

    if (!Array.isArray(recommendations) || recommendations.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'rec-empty-message';
      empty.textContent = 'No recommendations were returned. Try adjusting your preferences.';
      recommendationsGrid.appendChild(empty);
      return;
    }

    recommendations.slice(0, 3).forEach(function (rec, index) {
      recommendationsGrid.appendChild(buildRecommendationCard(rec, index));
    });
  }

  // Exposed globally (this script runs in the page's global scope) so the
  // success-state layout can be previewed manually from the browser console
  // during frontend development, e.g.:
  //   renderRecommendations([{ makeModelYear: '2019-2021 Honda CR-V', ... }])
  // This is a developer aid only — it is never called automatically, and no
  // mock data is ever shown to a user as a real AI result.
  window.renderRecommendations = renderRecommendations;

  /* ---------- Ask AI Advisor chatbot (PRD.md Section 13 / DESIGN.md Section 15) ----------
     A single chat section appears below the Results area once at least one
     recommendation is on screen. The conversation (history + context) lives
     only in this closure's state for the current tab/session — no database,
     no accounts, consistent with AGENTS.md Section 1. The section resets
     (conversation cleared, context dropped) whenever the user clicks
     "Clear Form" or successfully generates a new set of recommendations, so
     an old conversation can never be mistaken for describing what's
     currently on screen. */

  var chatState = {
    history: [], // { role: 'user' | 'assistant', content }
    context: null, // { budget, condition, vehicleType, priorities, recommendations }
    isLoading: false
  };

  function scrollChatThreadToBottom() {
    chatThread.scrollTop = chatThread.scrollHeight;
  }

  function appendChatMessage(role, content) {
    var message = document.createElement('div');
    message.className = 'chat-message chat-message--' + role;

    if (role === 'ai') {
      var icon = document.createElement('span');
      icon.className = 'chat-message-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = CHAT_LOGOMARK_ICON;
      message.appendChild(icon);
    }

    var bubble = document.createElement('div');
    bubble.className = 'chat-message-bubble';
    bubble.textContent = content;
    message.appendChild(bubble);

    chatThread.appendChild(message);
    scrollChatThreadToBottom();
    return message;
  }

  function appendChatTypingIndicator() {
    var message = document.createElement('div');
    message.className = 'chat-message chat-message--ai';

    var icon = document.createElement('span');
    icon.className = 'chat-message-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = CHAT_LOGOMARK_ICON;
    message.appendChild(icon);

    var bubble = document.createElement('div');
    bubble.className = 'chat-message-bubble chat-typing-bubble';
    bubble.innerHTML =
      '<span class="chat-typing" aria-hidden="true">' +
      '<span class="chat-typing-dots"><span></span><span></span><span></span></span>' +
      '<span class="chat-typing-static">Thinking\u2026</span></span>';
    message.appendChild(bubble);

    chatThread.appendChild(message);
    scrollChatThreadToBottom();
    return message;
  }

  // A muted system-style bubble (neither user nor AI) preserving the failed
  // message alongside a "Try Again" action, so a failed send never loses
  // what the user typed (PRD.md Section 13, state 7).
  function appendChatError(message, onRetry) {
    var errorEl = document.createElement('div');
    errorEl.className = 'chat-message chat-message--error';
    errorEl.setAttribute('role', 'alert');

    var bubble = document.createElement('div');
    bubble.className = 'chat-message-bubble chat-error-bubble';
    bubble.textContent = message;
    errorEl.appendChild(bubble);

    var retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'chat-retry-btn';
    retryBtn.textContent = 'Try Again';
    retryBtn.addEventListener('click', function () {
      errorEl.remove();
      onRetry();
    });
    errorEl.appendChild(retryBtn);

    chatThread.appendChild(errorEl);
    scrollChatThreadToBottom();
    return errorEl;
  }

  function resizeChatInput() {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
  }

  function updateChatComposerState() {
    var length = chatInput.value.length;
    chatCharCount.textContent = length + '/' + CHAT_MAX_MESSAGE_LENGTH;
    chatCharCount.classList.toggle('is-limit', length >= CHAT_MAX_MESSAGE_LENGTH);

    var trimmedLength = chatInput.value.trim().length;
    chatSendBtn.disabled =
      chatState.isLoading || trimmedLength === 0 || length > CHAT_MAX_MESSAGE_LENGTH;
  }

  function setChatLoading(isLoading) {
    chatState.isLoading = isLoading;
    chatInput.disabled = isLoading;
    chatSendBtn.classList.toggle('is-loading', isLoading);
    Array.prototype.forEach.call(chatChips.querySelectorAll('.chat-chip'), function (chip) {
      chip.disabled = isLoading;
    });
    updateChatComposerState();
  }

  // Sends one message to /api/chat and renders the loading/success/error
  // states (PRD.md Section 13, states 3/4/7). Re-usable for both the first
  // send attempt and a "Try Again" retry of the same failed message.
  function performChatRequest(text) {
    setChatLoading(true);
    var typingEl = appendChatTypingIndicator();

    requestChatReply({
      message: text,
      history: chatState.history.slice(-CHAT_MAX_HISTORY),
      context: chatState.context
    })
      .then(function (data) {
        typingEl.remove();
        appendChatMessage('ai', data.reply);
        chatState.history.push({ role: 'user', content: text });
        chatState.history.push({ role: 'assistant', content: data.reply });
        chatState.history = chatState.history.slice(-CHAT_MAX_HISTORY);
      })
      .catch(function (error) {
        typingEl.remove();
        appendChatError(error.message || 'Something went wrong. Please try again.', function () {
          performChatRequest(text);
        });
      })
      .finally(function () {
        setChatLoading(false);
      });
  }

  function sendCurrentChatMessage() {
    var text = chatInput.value.trim();
    if (!text || chatState.isLoading || text.length > CHAT_MAX_MESSAGE_LENGTH) {
      return;
    }

    chatInput.value = '';
    resizeChatInput();
    updateChatComposerState();

    appendChatMessage('user', text);
    performChatRequest(text);
  }

  // Shows the chat section with a fresh conversation for a new successful
  // set of recommendations (PRD.md Section 13, states 1/2/9).
  function showChatSection(context) {
    chatState.context = context;
    chatState.history = [];
    chatThread.innerHTML = '';
    chatInput.value = '';
    resizeChatInput();
    updateChatComposerState();
    chatSection.hidden = false;
  }

  // Hides the chat section and clears its conversation/context entirely —
  // used by "Clear Form" and whenever a new recommendations request starts,
  // since the old conversation's context no longer matches what's on screen
  // (PRD.md Section 13, states 1/9).
  function hideChatSection() {
    chatSection.hidden = true;
    chatState.context = null;
    chatState.history = [];
    chatThread.innerHTML = '';
    chatInput.value = '';
    resizeChatInput();
    setChatLoading(false);
  }

  if (chatForm) {
    chatForm.addEventListener('submit', function (event) {
      event.preventDefault();
      sendCurrentChatMessage();
    });

    chatInput.addEventListener('input', function () {
      resizeChatInput();
      updateChatComposerState();
    });

    // Enter sends the message; Shift+Enter inserts a newline, matching
    // common chat UX conventions.
    chatInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendCurrentChatMessage();
      }
    });

    chatChips.addEventListener('click', function (event) {
      var chip = event.target.closest('.chat-chip');
      if (!chip || chip.disabled || chatState.isLoading) {
        return;
      }
      chatInput.value = chip.getAttribute('data-question') || chip.textContent;
      sendCurrentChatMessage();
    });
  }

  /* ---------- Clear Form ---------- */
  // Resets the form to its default state and clears any results/errors,
  // entirely client-side (no request to the serverless function/AI).

  function clearForm() {
    budgetInput.value = '';
    clearFieldError(budgetError);
    budgetInput.classList.remove('has-error');
    updateBudgetPreview();

    form.querySelector('#condition-either').checked = true;
    form.querySelector('#type-any').checked = true;

    priorityInputs.forEach(function (input) {
      input.checked = false;
      var card = input.nextElementSibling;
      if (card) {
        card.classList.remove('is-blocked');
      }
    });
    clearFieldError(prioritiesError);

    hideFormBanner();
    clearRecommendations();
    hideChatSection();
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', clearForm);
  }

  /* ---------- Submit handler ---------- */

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    hideFormBanner();

    var result = validateForm();
    if (!result.valid) {
      return;
    }

    // A new request invalidates any existing chat conversation, since it no
    // longer matches whatever recommendations end up on screen (PRD.md
    // Section 13, state 9).
    hideChatSection();
    setLoading(true);

    requestRecommendations(result.payload)
      .then(function (data) {
        var recommendations = (data && data.recommendations) || data;
        renderRecommendations(recommendations);

        var displayed = Array.isArray(recommendations) ? recommendations.slice(0, 3) : [];
        if (displayed.length > 0) {
          showChatSection({
            budget: result.payload.budget,
            condition: result.payload.condition,
            vehicleType: result.payload.vehicleType,
            priorities: result.payload.priorities,
            recommendations: displayed
          });
        }
      })
      .catch(function (error) {
        clearRecommendations();
        showFormBanner(error.message || 'Something went wrong. Please try again.');
      })
      .finally(function () {
        setLoading(false);
      });
  });
})();
