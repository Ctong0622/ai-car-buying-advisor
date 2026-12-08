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

    if (rec.makeModelYear) {
      card.appendChild(buildVehiclePhotosLink(rec.makeModelYear));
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

    setLoading(true);

    requestRecommendations(result.payload)
      .then(function (data) {
        var recommendations = (data && data.recommendations) || data;
        renderRecommendations(recommendations);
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
