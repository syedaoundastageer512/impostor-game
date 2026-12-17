(function () {
  'use strict';
  if (window.__imposterAnalytics) return;
  window.__imposterAnalytics = true;

  var CONSENT_KEY = 'ga-consent';
  function consentChoice() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function hasConsent() { return consentChoice() === 'granted'; }

  function playerCount() {
    return document.querySelectorAll('input[name="playerName"]').length;
  }
  function selectedCategories() {
    var values = [];
    document.querySelectorAll('input[name="category"]:checked').forEach(function (input) {
      values.push(input.value);
    });
    return values.join(',');
  }
  function send(name, params) {
    if (!hasConsent() || typeof window.gtag !== 'function') return;
    var payload = { player_count: playerCount() };
    if (params) {
      Object.keys(params).forEach(function (key) { payload[key] = params[key]; });
    }
    window.gtag('event', name, payload);
  }

  var gameActive = false;
  var completedThisRound = false;

  document.addEventListener('change', function (event) {
    var target = event.target;
    if (target && target.name === 'category' && target.checked) {
      send('category_select', { category: target.value });
    }
  });

  var setupForm = document.getElementById('setup-form');
  if (setupForm) {
    setupForm.addEventListener('submit', function () {
      window.setTimeout(function () {
        var handoff = document.getElementById('handoff-panel');
        if (handoff && !handoff.hidden && !gameActive) {
          gameActive = true;
          completedThisRound = false;
          send('game_start', { category: selectedCategories() });
        }
      }, 0);
    });
  }

  var resultsPanel = document.getElementById('results-panel');
  if (resultsPanel && window.MutationObserver) {
    new MutationObserver(function () {
      if (!resultsPanel.hidden && gameActive && !completedThisRound) {
        completedThisRound = true;
        gameActive = false;
        send('game_complete', { category: selectedCategories() });
      }
    }).observe(resultsPanel, { attributes: true, attributeFilter: ['hidden'] });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest ? event.target.closest('button') : null;
    if (!button || !button.id) return;
    if (button.id === 'play-again' || button.id === 'restart-round' || button.id === 'restart-interrupted') {
      gameActive = true;
      completedThisRound = false;
      send('game_restart', { category: selectedCategories() });
    } else if (button.id === 'confirm-restart' && gameActive) {
      gameActive = false;
      send('game_cancel', { category: selectedCategories() });
    }
  });

  function showConsentBanner() {
    if (consentChoice() || document.getElementById('ga-consent-banner')) return;
    var banner = document.createElement('div');
    banner.id = 'ga-consent-banner';
    banner.className = 'ga-consent-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Analytics consent');
    banner.innerHTML =
      '<p>We use Google Analytics cookies to understand how the game is used. No player names or game words are sent.</p>' +
      '<div class="ga-consent-actions">' +
      '<button type="button" class="button button-primary" id="ga-consent-accept">Accept</button>' +
      '<button type="button" class="button" id="ga-consent-decline">Decline</button>' +
      '</div>';
    document.body.appendChild(banner);
    document.getElementById('ga-consent-accept').addEventListener('click', function () {
      try { localStorage.setItem(CONSENT_KEY, 'granted'); } catch (e) {}
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', { analytics_storage: 'granted' });
      }
      if (typeof window.__loadGA === 'function') window.__loadGA();
      banner.remove();
    });
    document.getElementById('ga-consent-decline').addEventListener('click', function () {
      try { localStorage.setItem(CONSENT_KEY, 'denied'); } catch (e) {}
      banner.remove();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showConsentBanner);
  } else {
    showConsentBanner();
  }
})();
