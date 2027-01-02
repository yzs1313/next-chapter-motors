/* =========================================================
   Careers / job application page
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);

const state = {
  open: true,
  settings: {},
  user: null,
  application: null
};

function applySettings() {
  const s = state.settings || {};
  document.querySelectorAll('[data-site-name]').forEach((el) => {
    el.textContent = s.name || 'NEXT CHAPTER MOTORS';
  });

  const discord = s.discord || 'https://discord.gg/outlaw';
  const closedDiscord = $('#closedDiscord');
  if (closedDiscord) closedDiscord.href = discord;

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
}

function applyStatus() {
  const open = state.open;

  const badge = $('#appStatus');
  if (badge) badge.classList.toggle('is-closed', !open);

  const text = $('#appStatusText');
  if (text) text.textContent = I18N.t(open ? 'jobs.statusOpen' : 'jobs.statusClosed');

  const canApply = open && Boolean(state.user) && !state.application;
  const form = $('#applyForm');
  if (form) form.hidden = !canApply;

  $('#loginBox').hidden = !open || Boolean(state.user);
  $('#accountBar').hidden = !state.user;
  if (state.user) $('#accountName').textContent = '@' + state.user.username;

  const applied = $('#appliedBox');
  applied.hidden = !state.application;
  if (state.application) {
    $('#appliedText').textContent = I18N.t(
      state.application === 'accepted'
        ? 'careers.accepted'
        : state.application === 'rejected'
        ? 'careers.rejected'
        : 'careers.pending'
    );
  }

  const closed = $('#closedBox');
  if (closed) closed.hidden = open || Boolean(state.application);

  if (!open) {
    const msg = $('#applyMsg');
    if (msg) {
      msg.className = 'alert';
      msg.textContent = '';
    }
  }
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

async function loadApplicant() {
  try {
    const data = await fetch('/api/applicant').then((r) => r.json());
    state.user = data.user;
    state.application = data.application;
  } catch (_) {
    state.user = null;
  }
  applyStatus();
}

function showMessage(message, type) {
  const el = $('#applyMsg');
  if (!el) return;
  el.textContent = message;
  el.className = `alert${message ? ' show' : ''}${type ? ' ' + type : ''}`;
  if (message) {
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function payloadFromForm(form) {
  const get = (name) => {
    const el = form.elements.namedItem(name);
    return el ? String(el.value || '').trim() : '';
  };

  return {
    name: get('character'),
    age: get('age') || null,
    playtime: get('playtime'),
    experience: get('experience'),
    availability: get('availability'),
    why: get('why'),
    skills: get('skills'),
    scenario: get('scenario')
  };
}

async function submitApplication(event) {
  event.preventDefault();

  if (!state.open) {
    applyStatus();
    return;
  }

  const form = $('#applyForm');
  if (!form.reportValidity()) return;

  const payload = payloadFromForm(form);

  if (
    payload.name.length < 2 ||
    payload.why.length < 20 ||
    payload.skills.length < 15 ||
    payload.scenario.length < 15 ||
    !payload.playtime ||
    !payload.experience ||
    !payload.availability
  ) {
    showMessage(I18N.t('careers.requiredFields'), 'error');
    return;
  }

  const btn = $('#applySubmit');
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
      form.reset();
      state.application = 'pending';
      applyStatus();
      return;
    }
    if (res.status === 401) {
      state.user = null;
      applyStatus();
      return;
    }
    if (res.status === 409) {
      await loadApplicant();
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
      showMessage(I18N.t('careers.requiredFields'), 'error');
      return;
    }
    showMessage(I18N.t('careers.error'), 'error');
  } catch (_) {
    showMessage(I18N.t('careers.error'), 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = I18N.t('careers.submit');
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
  await loadApplicant();

  $('#accountLogout').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    location.href = '/careers';
  });

  const showLoginError = () => {
    if (!new URLSearchParams(location.search).get('error')) return;
    const el = $('#loginMsg');
    el.textContent = I18N.t('careers.loginError');
    el.className = 'alert show error';
  };
  showLoginError();

  const form = $('#applyForm');
  if (form) form.addEventListener('submit', submitApplication);

  document.addEventListener('langchange', () => {
    applySettings();
    applyStatus();
    showLoginError();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
