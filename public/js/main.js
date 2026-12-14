/* =========================================================
   NEXT CHAPTER MOTORS — front-end logic
   ========================================================= */

const state = {
  cars: [],
  streams: [],
  settings: {},
  stats: { available: 0, total: 0, sold: 0 },
  category: 'all',
  query: '',
  sort: 'featured',
  openCarId: null,
  applyOpen: true
};

const moneyFmt = new Intl.NumberFormat('en-US');

function $(sel, root = document) {
  return root.querySelector(sel);
}
function $$(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function formatMoney(value) {
  const currency = (state.settings.currency || '$').trim();
  const number = moneyFmt.format(Number(value) || 0);
  if (currency === '$') return `$${number}`;
  return `${number} ${currency}`;
}

function categoryLabel(category) {
  const key = `cat.${category}`;
  const label = I18N.t(key);
  return label === key ? category : label;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ------------------------------------------------------------------ */
/* Data loading                                                        */
/* ------------------------------------------------------------------ */

async function loadData() {
  try {
    const [settingsRes, carsRes, statsRes, applyRes, streamsRes] = await Promise.all([
      fetch('/api/settings').then((r) => r.json()),
      fetch('/api/cars').then((r) => r.json()),
      fetch('/api/stats').then((r) => r.json()),
      fetch('/api/applications/status').then((r) => r.json()).catch(() => ({ open: true })),
      fetch('/api/streams').then((r) => (r.ok ? r.json() : [])).catch(() => [])
    ]);
    state.settings = settingsRes || {};
    state.cars = Array.isArray(carsRes) ? carsRes : [];
    state.streams = Array.isArray(streamsRes) ? streamsRes : [];
    state.stats = statsRes || { available: state.cars.length };
    state.applyOpen = applyRes ? applyRes.open !== false : true;
  } catch (err) {
    console.error('Failed to load data', err);
  }
}

/* ------------------------------------------------------------------ */
/* Settings bindings                                                   */
/* ------------------------------------------------------------------ */

function applySettings() {
  const s = state.settings;

  $$('[data-site-name]').forEach((el) => {
    el.textContent = s.name || 'NEXT CHAPTER MOTORS';
  });
  $$('[data-server-name]').forEach((el) => {
    el.textContent = s.serverName || 'OUT LAW';
  });
  $$('[data-hours]').forEach((el) => {
    el.textContent = (I18N.lang === 'ar' ? s.hoursAr : s.hoursEn) || '—';
  });
  $$('[data-discord-label]').forEach((el) => {
    el.textContent = s.discordLabel || 'discord.gg';
  });
  $$('[data-phone]').forEach((el) => {
    el.textContent = s.phone || '';
  });

  const phoneRow = $('#phoneRow');
  if (phoneRow) phoneRow.hidden = !s.phone;

  const discord = s.discord || 'https://discord.gg/outlaw';
  ['discordLink', 'discordLinkFooter', 'modalCta'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = discord;
  });

  const heroImage = $('#heroImage');
  if (heroImage && s.heroImage) heroImage.src = s.heroImage;

  // editable copy (falls back to built-in translations when empty)
  const about = I18N.lang === 'ar' ? s.aboutAr : s.aboutEn;
  const heroDesc = $('#heroDesc');
  if (heroDesc && about) heroDesc.textContent = about;

  const tagline = I18N.lang === 'ar' ? s.taglineAr : s.taglineEn;
  const footerDesc = $('#footerDesc');
  if (footerDesc && tagline) footerDesc.textContent = tagline;
}

function applyJobsStatus() {
  const badge = $('#jobsStatus');
  const text = $('#jobsStatusText');
  const open = state.applyOpen !== false;
  if (badge) badge.classList.toggle('is-closed', !open);
  if (text) text.textContent = I18N.t(open ? 'jobs.statusOpen' : 'jobs.statusClosed');
}

function buildTicker() {  const track = $('#tickerTrack');
  if (!track) return;
  const names = state.cars.length
    ? state.cars.map((c) => c.name)
    : ['Zentorno', 'Adder', 'Sultan RS', 'Elegy RH8', 'Dominator', 'Insurgent'];
  const line = names.concat(names);
  track.innerHTML = line.map((n) => `<span>${escapeHtml(n)}</span>`).join('');
}

/* ------------------------------------------------------------------ */
/* Streams                                                             */
/* ------------------------------------------------------------------ */

const PLATFORM_NAMES = {
  twitch: 'Twitch',
  youtube: 'YouTube',
  kick: 'Kick',
  tiktok: 'TikTok',
  other: 'Other'
};

function renderStreams() {
  const section = $('#streams');
  const grid = $('#streamsGrid');
  if (!section || !grid) return;

  const list = Array.isArray(state.streams) ? state.streams.slice() : [];
  const navLink = $('#navStreams');

  if (!list.length) {
    section.hidden = true;
    if (navLink) navLink.hidden = true;
    grid.innerHTML = '';
    return;
  }

  section.hidden = false;
  if (navLink) navLink.hidden = false;

  list.sort((a, b) => Number(Boolean(b.live)) - Number(Boolean(a.live)));

  grid.innerHTML = list
    .map((stream) => {
      const platform = stream.platform || 'other';
      const live = Boolean(stream.live);
      const channel = String(stream.channel || '').replace(/^@/, '');
      const label = platform === 'other' ? I18N.t('streams.other') : PLATFORM_NAMES[platform] || platform;
      return `
        <article class="stream-card${live ? ' is-live' : ''}">
          <div class="stream-head">
            <span class="stream-platform platform-${escapeHtml(platform)}">${escapeHtml(label)}</span>
            <span class="stream-state${live ? ' is-on' : ''}"><span class="dot"></span>${I18N.t(live ? 'streams.live' : 'streams.offline')}</span>
          </div>
          <h3>${escapeHtml(stream.title)}</h3>
          ${channel ? `<p class="stream-channel" dir="ltr">@${escapeHtml(channel)}</p>` : ''}
          <a class="btn btn-outline btn-sm" href="${escapeHtml(stream.url)}" target="_blank" rel="noopener">${I18N.t('streams.watch')} ↗</a>
        </article>`;
    })
    .join('');
}

/* ------------------------------------------------------------------ */
/* Showroom rendering                                                  */
/* ------------------------------------------------------------------ */

function getFilteredCars() {
  const q = state.query.trim().toLowerCase();
  let cars = state.cars.filter((car) => {
    const inCategory = state.category === 'all' || car.category === state.category;
    if (!inCategory) return false;
    if (!q) return true;
    return [car.name, car.descAr, car.descEn, categoryLabel(car.category)]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const sorters = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || Number(a.sold) - Number(b.sold),
    priceAsc: (a, b) => (a.price || 0) - (b.price || 0),
    priceDesc: (a, b) => (b.price || 0) - (a.price || 0),
    name: (a, b) => String(a.name).localeCompare(String(b.name))
  };
  cars.sort(sorters[state.sort] || sorters.featured);
  return cars;
}

const ICON_SPEED = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20a8 8 0 1 1 8-8"/><path d="m12 12 5-4"/><circle cx="12" cy="12" r="1.6"/></svg>';
const ICON_SEATS = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6"/><path d="M18 14c2 .6 3 2.2 3 4"/></svg>';
const ICON_ACCEL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>';

function carCard(car) {
  const sold = Boolean(car.sold);
  const stock = Number(car.stock) || 0;
  const desc = I18N.lang === 'ar' ? car.descAr : car.descEn;
  const lowStock = stock > 0 && stock <= 2;

  return `
    <article class="car-card ${sold ? 'is-sold' : ''}" data-id="${escapeHtml(car.id)}">
      <div class="car-media">
        <span class="cat-tag">${escapeHtml(categoryLabel(car.category))}</span>
        ${car.featured && !sold ? `<span class="badge featured">${I18N.t('card.featured')}</span>` : ''}
        <img src="${escapeHtml(car.image)}" alt="${escapeHtml(car.name)}" loading="lazy" />
        <span class="img-fallback" hidden>${escapeHtml(car.name)}</span>
        ${sold ? `<span class="badge sold">${I18N.t('card.sold')}</span>` : ''}
      </div>
      <div class="car-body">
        <div class="car-top">
          <h3 class="car-name">${escapeHtml(car.name)}</h3>
          <span class="car-price">${formatMoney(car.price)}</span>
        </div>
        <p class="car-desc-line" style="margin:0;color:var(--muted);font-size:13px;min-height:2.6em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${escapeHtml(desc)}</p>
        <div class="car-specs">
          <span>${ICON_SPEED} ${Number(car.speed) || 0} ${I18N.t('card.kmh')}</span>
          <span>${ICON_ACCEL} ${Number(car.accel) || 0}%</span>
          <span>${ICON_SEATS} ${Number(car.seats) || 2}</span>
        </div>
        <div class="car-foot">
          <button class="btn btn-outline" type="button" data-open="${escapeHtml(car.id)}">${I18N.t('card.details')}</button>
          <span class="stock-note ${lowStock ? 'low' : ''}">
            ${sold ? I18N.t('card.sold') : stock > 0 ? `<strong>${stock}</strong> ${I18N.t('card.stockLeft')}` : '—'}
          </span>
        </div>
      </div>
    </article>`;
}

function renderCars() {
  const grid = $('#carsGrid');
  const empty = $('#emptyState');
  const countEl = $('#resultsCount');
  if (!grid) return;

  const cars = getFilteredCars();
  if (countEl) countEl.textContent = cars.length;

  if (!cars.length) {
    grid.innerHTML = '';
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;
  grid.innerHTML = cars.map(carCard).join('');
}

/* image fallback */
document.addEventListener(
  'error',
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fallback = img.parentElement && img.parentElement.querySelector('.img-fallback');
    if (fallback) {
      fallback.hidden = false;
      img.style.visibility = 'hidden';
    }
  },
  true
);

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

function openModal(id) {
  const car = state.cars.find((c) => c.id === id);
  if (!car) return;
  state.openCarId = id;

  const desc = I18N.lang === 'ar' ? car.descAr : car.descEn;
  const sold = Boolean(car.sold);
  const stock = Number(car.stock) || 0;

  $('#modalImage').src = car.image;
  $('#modalImage').alt = car.name;
  $('#modalName').textContent = car.name;
  $('#modalCategory').textContent = categoryLabel(car.category);
  $('#modalPrice').textContent = formatMoney(car.price);
  $('#modalDesc').textContent = sold ? `${desc}\n${I18N.t('modal.soldNotice')}` : desc;
  $('#modalSpeed').textContent = `${Number(car.speed) || 0} ${I18N.t('card.kmh')}`;
  $('#modalAccel').textContent = `${Number(car.accel) || 0}%`;
  $('#modalSeats').textContent = `${Number(car.seats) || 2} ${I18N.t('card.seats')}`;
  $('#modalStock').textContent = sold ? I18N.t('card.sold') : stock > 0 ? String(stock) : '—';
  $('#modalSold').hidden = !sold;
  $('#modalCta').href = state.settings.discord || '#';

  const modal = $('#carModal');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  state.openCarId = null;
  $('#carModal').hidden = true;
  document.body.style.overflow = '';
}

/* ------------------------------------------------------------------ */
/* Counters                                                            */
/* ------------------------------------------------------------------ */

function animateCount(el, target) {
  const duration = 1100;
  const start = performance.now();
  const from = 0;
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (target - from) * eased).toLocaleString('en-US');
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function startCounters() {
  const available = $('#header') ? document.querySelector('[data-count="available"]') : null;
  if (available) animateCount(available, state.stats.available || 0);
  const clients = document.querySelector('[data-count="clients"]');
  if (clients) animateCount(clients, 500);
}

/* ------------------------------------------------------------------ */
/* UI wiring                                                           */
/* ------------------------------------------------------------------ */

function wireUI() {
  // language
  const langToggle = $('#langToggle');
  if (langToggle) langToggle.addEventListener('click', () => I18N.toggle());

  // mobile menu
  const menuBtn = $('#menuBtn');
  const nav = $('#nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      menuBtn.classList.toggle('open');
      nav.classList.toggle('open');
    });
    nav.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') {
        menuBtn.classList.remove('open');
        nav.classList.remove('open');
      }
    });
  }

  // header scroll
  const header = $('#header');
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // category chips
  const chips = $('#categoryChips');
  if (chips) {
    chips.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      state.category = chip.dataset.category;
      $$('.chip', chips).forEach((c) => c.classList.toggle('is-active', c === chip));
      renderCars();
    });
  }

  // search
  const search = $('#searchInput');
  if (search) {
    let timer;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.query = search.value;
        renderCars();
      }, 120);
    });
  }

  // sort
  const sortSelect = $('#sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      renderCars();
    });
  }

  // reset
  const reset = $('#resetFilters');
  if (reset) {
    reset.addEventListener('click', () => {
      state.category = 'all';
      state.query = '';
      state.sort = 'featured';
      if (search) search.value = '';
      if (sortSelect) sortSelect.value = 'featured';
      $$('.chip', chips).forEach((c) => c.classList.toggle('is-active', c.dataset.category === 'all'));
      renderCars();
    });
  }

  // cards -> modal
  const grid = $('#carsGrid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open]');
      if (btn) openModal(btn.dataset.open);
    });
  }

  // modal close
  $$('[data-close-modal]').forEach((el) => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#carModal').hidden) closeModal();
  });

  // reveal
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // re-render on language change
  document.addEventListener('langchange', () => {
    applySettings();
    applyJobsStatus();
    buildTicker();
    renderCars();
    renderStreams();
    if (state.openCarId) openModal(state.openCarId);
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

async function boot() {
  I18N.setLang(I18N.lang);
  wireUI();
  await loadData();
  applySettings();
  applyJobsStatus();
  buildTicker();
  renderCars();
  renderStreams();
  startCounters();

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
