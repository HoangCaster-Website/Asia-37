(function () {
  'use strict';

  const storageKey = 'asia37-consent-v1';
  const storageLifetime = 180 * 24 * 60 * 60 * 1000;
  const banner = document.getElementById('cookie-banner');
  const heading = document.getElementById('cookie-title');
  const footerSettings = document.getElementById('cookie-einstellungen');
  const map = document.getElementById('restaurant-map');
  const mapPlaceholder = document.getElementById('map-placeholder');
  const mapTemplate = document.getElementById('map-embed');
  let settingsTrigger;

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved?.expires > Date.now() && ['maps', 'necessary'].includes(saved.choice)) return saved.choice;
      if (saved?.expires <= Date.now()) localStorage.removeItem(storageKey);
    } catch {
      // Without browser storage, the visitor can still choose for this page.
    }
    return null;
  }

  function updateBannerClearance() {
    const clearance = banner.hidden ? 0 : Math.ceil(banner.getBoundingClientRect().height) + 12;
    document.documentElement.style.setProperty('--cookie-clearance', `${clearance}px`);
  }

  function applyChoice(choice) {
    const enabled = choice === 'maps';
    const frame = map.querySelector('iframe');
    if (enabled && !frame) map.append(mapTemplate.content.cloneNode(true));
    if (!enabled) frame?.remove();
    mapPlaceholder.hidden = enabled;
    banner.hidden = Boolean(choice);
    updateBannerClearance();
  }

  let currentChoice = readChoice();
  applyChoice(currentChoice);

  function openSettings(trigger) {
    settingsTrigger = trigger;
    banner.hidden = false;
    updateBannerClearance();
    heading.focus({ preventScroll: true });
  }

  function closeSettings() {
    applyChoice(currentChoice);
    if (banner.hidden && settingsTrigger) {
      const focusTarget = settingsTrigger.closest('[hidden]') ? map : settingsTrigger;
      focusTarget.focus({ preventScroll: true });
    }
    settingsTrigger = null;
  }

  document.querySelectorAll('[data-cookie-settings]').forEach(button => {
    button.hidden = false;
    button.setAttribute('aria-controls', banner.id);
    button.addEventListener('click', () => openSettings(button));
  });

  banner.querySelectorAll('[data-consent]').forEach(button => {
    button.addEventListener('click', () => {
      currentChoice = button.dataset.consent;
      try {
        localStorage.setItem(storageKey, JSON.stringify({ choice: currentChoice, expires: Date.now() + storageLifetime }));
      } catch {
        // The choice still applies until this page is closed or reloaded.
      }
      closeSettings();
    });
  });

  banner.addEventListener('keydown', event => {
    if (event.key === 'Escape' && currentChoice) closeSettings();
  });

  function syncStoredChoice() {
    currentChoice = readChoice();
    closeSettings();
  }

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) syncStoredChoice();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncStoredChoice();
  });

  function openFromLink() {
    if (window.location.hash === `#${footerSettings.id}`) openSettings(footerSettings);
  }
  window.addEventListener('hashchange', openFromLink);
  openFromLink();

  window.addEventListener('resize', updateBannerClearance);
  if ('ResizeObserver' in window) new ResizeObserver(updateBannerClearance).observe(banner);
})();
