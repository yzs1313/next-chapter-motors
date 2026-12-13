/* =========================================================
   Careers / job application page
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const state = {
  open: true,
  settings: {}
};

function applySettings() {
  const s = state.settings || {};
  $$('[data-site-name]').forEach((el) => {
    el.textContent = s.name || 'NEXT CHAPTER MOTORS';
  });

  const discord = s.discord || 'https://discord.gg/outlaw';
  $$('#closedDiscord').forEach((el) => {
    el.href = discord;
  });

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
}

function applyStatus() {
  const open = state.open;
  const badge = $('#appStatus');
  if (badge) badge.classList.toggle('is-closed', !open);

  const text = $('#appStatusText');
  if (text) text.textContent = I18N.t(open ? 'jobs.statusOpen' : 'jobs.statusClosed');

  const form = $('#applyForm');
  if (form) form.hidden = !open;

  const closed = $('#closedBox');
  if (closed) closed.hidden = open;
}

async function loadStatus() {
  try {
    const res = await fetch('/api/applications/status');
    const data = await res.json();
    state.open = Boolean(data.open);
  } catch (_) {
    state.open = false;
  }
  applyStatus();
}

function showMessage(message, type) {
  const el = $('#applyMsg');
  if (!el) return;
  el.textContent = message;
  el.className = `cmsg ${type || ''}`.trim();
  el.hidden = !message;
}

async function submitApplication(event) {
  event.preventDefault();
  if (!state.open) {
    applyStatus();
    return;
  }

  const name = $('#a-name').value.trim();
  const discord = $('#a-discord').value.trim();

  if (name.length < 2 || discord.length < 2) {
    showMessage(I18N.t('careers.required'), 'error');
    return;
  }

  const payload = {
    name,
    discord,
    discordId: $('#a-discordId').value.trim(),
    age: $('#a-age').value.trim() || null,
    contact: $('#a-contact').value.trim(),
    availability: $('#a-availability').value.trim(),
    experience: $('#a-experience').value.trim(),
    about: $('#a-about').value.trim()
  };

  const btn = $('#applySubmit');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = I18N.t('careers.sending');
  showMessage('', '');

  try {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 201) {
      $('#applyForm').reset();
      $('#applyForm').hidden = true;
      showMessage(I18N.t('careers.success'), 'success');
      return;
    }
    if (res.status === 403 || data.error === 'closed') {
      state.open = false;
      applyStatus();
      return;
    }
    if (res.status === 429) {
      showMessage(I18N.t('careers.tooFast'), 'error');
      return;
    }
    if (res.status === 400) {
      showMessage(I18N.t('careers.required'), 'error');
      return;
    }
    showMessage(I18N.t('careers.error'), 'error');
  } catch (_) {
    showMessage(I18N.t('careers.error'), 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
}

async function boot() {
  I18N.setLang(I18N.lang);

  const toggle = $('#langToggle');
  if (toggle) toggle.addEventListener('click', () => I18N.toggle());

  try {
    state.settings = await fetch('/api/settings').then((r) => r.json());
  } catch (_) {}

  applySettings();
  await loadStatus();

  const form = $('#applyForm');
  if (form) form.addEventListener('submit', submitApplication);

  document.addEventListener('langchange', () => {
    applySettings();
    applyStatus();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
