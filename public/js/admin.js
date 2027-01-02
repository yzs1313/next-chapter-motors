/* =========================================================
   Admin panel logic
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let me = null;
let cars = [];
let settings = {};
let applications = { open: true, items: [] };
let streams = [];

const PLATFORM_LABELS = {
  twitch: 'Twitch',
  youtube: 'YouTube',
  kick: 'Kick',
  tiktok: 'TikTok',
  other: 'أخرى'
};

const CAT_LABELS = {
  a: 'كلاس A',
  b: 'كلاس B',
  c: 'كلاس C'
};

function formatMoney(value) {
  const currency = (settings.currency || '$').trim();
  const number = new Intl.NumberFormat('en-US').format(Number(value) || 0);
  return currency === '$' ? `$${number}` : `${number} ${currency}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toast(message, type = 'success') {
  const el = $('#toast');
  el.textContent = message;
  el.className = `toast ${type}`;
  el.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (res.status === 401) {
    location.href = '/admin';
    return;
  }
  let data = null;
  try { data = await res.json(); } catch (_) {}
  if (!res.ok) {
    const err = new Error((data && (data.message || data.error)) || (res.status === 403 ? 'غير مصرح' : 'Request failed'));
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function applyBrand(name) {
  if (!name) return;
  $('#loginBrandName').textContent = name;
  $('#adminBrandName').textContent = name;
  document.title = `لوحة الإدارة | ${name}`;
}

async function init() {
  const params = new URLSearchParams(location.search);
  const error = params.get('error');

  try {
    const brand = await api('/api/settings');
    applyBrand(brand.name);
  } catch (_) {}

  try {
    me = await api('/api/me');
  } catch (err) {
    showLogin('تعذر الاتصال بالسيرفر. تأكد أن السيرفر شغّال.');
    return;
  }

  $('#adminLoading').hidden = true;

  if (me.roleBased) {
    const roleHint = $('#roleHint');
    if (roleHint) roleHint.hidden = false;
  }

  if (!me.user) {
    let message = '';
    if (error === 'config' || !me.configured) {
      message =
        'ديسكورد غير مُفعّل بعد. افتح ملف <code>.env</code> وأضف <code>DISCORD_CLIENT_ID</code> و <code>DISCORD_CLIENT_SECRET</code> ثم أعد تشغيل السيرفر.';
    } else if (error === 'state') {
      message = 'انتهت صلاحية محاولة الدخول، جرّب مرة أخرى.';
    } else if (error === 'scope') {
      message =
        'أعد تسجيل الدخول ووافق على صلاحية <b>الوصول لسيرفراتك</b> عشان نقدر نتحقق من رتبتك في ديسكورد.';
    } else if (error === 'token' || error === 'user') {
      message = 'فشل الاتصال بديسكورد. تحقق من بيانات التطبيق والـ Redirect URI.';
    } else if (error) {
      message = 'حدث خطأ غير متوقع أثناء تسجيل الدخول.';
    }
    showLogin(message, Boolean(message));
    return;
  }

  if (!me.isAdmin) {
    if (me.roleBased) {
      $('#deniedHint').textContent = 'حسابك مسجّل، لكن ما عندك رتبة الإدارة في سيرفر ديسكورد.';
      $('#deniedHow').innerHTML =
        'اطلب من إدارة السيرفر إعطاءك <strong>رتبة الإدارة</strong>، بعدها سجّل خروج وادخل من جديد.';
    }
    $('#myId').textContent = me.user.id;
    $('#deniedScreen').hidden = false;
    $('#logoutDenied').addEventListener('click', logout);
    $('#copyId').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(me.user.id);
        toast('تم نسخ الآيدي');
      } catch (_) {
        toast('تعذر النسخ، حدد الآيدي يدوياً', 'error');
      }
    });
    return;
  }

  // authorized
  $('#adminShell').hidden = false;
  const name = me.user.name || me.user.username || 'Admin';
  $('#adminName').textContent = name;
  if (me.user.avatar) {
    const img = $('#adminAvatar');
    img.src = me.user.avatar;
    img.hidden = false;
    $('#avatarFallback').hidden = true;
  } else {
    $('#avatarFallback').textContent = name.charAt(0).toUpperCase();
  }

  wireAdmin();
  await Promise.all([loadCars(), loadSettings(), loadApplications(), loadStreams()]);
}

function showLogin(message, isError = false) {
  $('#adminLoading').hidden = true;
  $('#loginScreen').hidden = false;
  if (message) {
    const alert = $('#loginAlert');
    alert.innerHTML = message;
    alert.hidden = false;
    if (!isError) alert.classList.add('info');
  }
  $('#discordLogin').addEventListener('click', () => {
    location.href = '/auth/discord';
  });
}

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  location.href = '/admin';
}

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

async function loadCars() {
  cars = await api('/api/cars');
  renderCars();
}

async function loadSettings() {
  settings = await api('/api/settings');
  fillSettingsForm();
}

function renderCars() {
  const tbody = $('#carsTableBody');
  const empty = $('#carsEmpty');

  const available = cars.filter((c) => !c.sold && Number(c.stock) !== 0);
  $('#statTotal').textContent = cars.length;
  $('#statAvailable').textContent = available.length;
  $('#statSold').textContent = cars.filter((c) => c.sold).length;
  $('#statCategories').textContent = new Set(cars.map((c) => c.category)).size;

  if (!cars.length) {
    tbody.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  tbody.innerHTML = cars
    .map((car) => {
      const stock = Number(car.stock) || 0;
      const status = car.sold
        ? '<span class="tag gray">مباع</span>'
        : stock > 0
        ? `<span class="tag green">متوفر (${stock})</span>`
        : '<span class="tag amber">على الطلب</span>';
      const featured = car.featured ? '<span class="tag blue">مميز</span>' : '';

      return `
        <tr data-id="${escapeHtml(car.id)}">
          <td>
            <div class="car-cell">
              <img class="car-thumb" src="${escapeHtml(car.image)}" alt="" loading="lazy" />
              <div>
                <strong>${escapeHtml(car.name)}</strong>
                <small>${escapeHtml(CAT_LABELS[car.category] || car.category)}</small>
              </div>
            </div>
          </td>
          <td><span class="pill-tag">${escapeHtml(CAT_LABELS[car.category] || car.category)}</span></td>
          <td><strong>${formatMoney(car.price)}</strong></td>
          <td>${stock}</td>
          <td><div class="status-badges">${status}${featured}</div></td>
          <td>
            <div class="row-actions">
              <button class="mini-btn" type="button" data-edit="${escapeHtml(car.id)}" title="تعديل">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button class="mini-btn danger" type="button" data-delete="${escapeHtml(car.id)}" title="حذف">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

/* ------------------------------------------------------------------ */
/* Car form                                                            */
/* ------------------------------------------------------------------ */

function openCarForm(car = null) {
  const modal = $('#carFormModal');
  $('#carForm').reset();
  $('#f-id').value = car ? car.id : '';
  $('#carFormTitle').textContent = car ? 'تعديل السيارة' : 'إضافة سيارة';

  if (car) {
    $('#f-name').value = car.name || '';
    $('#f-category').value = car.category || 'b';
    $('#f-price').value = car.price ?? '';
    $('#f-stock').value = car.stock ?? 1;
    $('#f-speed').value = car.speed ?? '';
    $('#f-accel').value = car.accel ?? '';
    $('#f-seats').value = car.seats ?? 2;
    $('#f-image').value = car.image || '';
    $('#f-descAr').value = car.descAr || '';
    $('#f-descEn').value = car.descEn || '';
    $('#f-featured').checked = Boolean(car.featured);
    $('#f-sold').checked = Boolean(car.sold);
  } else {
    $('#f-stock').value = 1;
    $('#f-seats').value = 2;
  }

  updatePreview('#f-image', '#carPreview');
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#f-name').focus(), 50);
}

function closeCarForm() {
  $('#carFormModal').hidden = true;
  document.body.style.overflow = '';
}

function carPayload() {
  return {
    name: $('#f-name').value.trim(),
    category: $('#f-category').value,
    price: Number($('#f-price').value) || 0,
    stock: Number($('#f-stock').value) || 0,
    speed: Number($('#f-speed').value) || 0,
    accel: Number($('#f-accel').value) || 0,
    seats: Number($('#f-seats').value) || 2,
    image: $('#f-image').value.trim(),
    descAr: $('#f-descAr').value.trim(),
    descEn: $('#f-descEn').value.trim(),
    featured: $('#f-featured').checked,
    sold: $('#f-sold').checked
  };
}

async function saveCar(event) {
  event.preventDefault();
  const id = $('#f-id').value;
  const payload = carPayload();
  if (!payload.name) {
    toast('اكتب اسم السيارة', 'error');
    return;
  }
  const btn = $('#carSaveBtn');
  btn.disabled = true;
  try {
    if (id) {
      await api(`/api/cars/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('تم تحديث السيارة');
    } else {
      await api('/api/cars', { method: 'POST', body: JSON.stringify(payload) });
      toast('تمت إضافة السيارة');
    }
    closeCarForm();
    await loadCars();
  } catch (err) {
    toast('صار خطأ: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteCar(id) {
  const car = cars.find((c) => c.id === id);
  if (!car) return;
  if (!confirm(`متأكد تبي تحذف "${car.name}"؟`)) return;
  try {
    await api(`/api/cars/${id}`, { method: 'DELETE' });
    toast('تم حذف السيارة');
    await loadCars();
  } catch (err) {
    toast('تعذر الحذف: ' + err.message, 'error');
  }
}

/* ------------------------------------------------------------------ */
/* Streams                                                             */
/* ------------------------------------------------------------------ */

async function loadStreams() {
  try {
    streams = await api('/api/streams');
  } catch (_) {
    streams = [];
  }
  renderStreams();
}

function renderStreams() {
  const tbody = $('#streamsTableBody');
  const empty = $('#streamsEmpty');
  if (!tbody) return;

  if (!Array.isArray(streams)) streams = [];

  if (!streams.length) {
    tbody.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  tbody.innerHTML = streams
    .map((stream) => {
      const platform = PLATFORM_LABELS[stream.platform] || stream.platform || 'أخرى';
      const live = Boolean(stream.live);
      const channel = String(stream.channel || '').replace(/^@/, '');
      return `
        <tr data-id="${escapeHtml(stream.id)}">
          <td>
            <div class="stream-cell">
              <strong>${escapeHtml(stream.title)}</strong>
              <small>${escapeHtml(formatAppDate(stream.createdAt))}</small>
            </div>
          </td>
          <td><span class="platform-tag platform-${escapeHtml(stream.platform || 'other')}">${escapeHtml(platform)}</span></td>
          <td><span class="stream-channel" dir="ltr">${channel ? '@' + escapeHtml(channel) : '—'}</span></td>
          <td>${live ? '<span class="tag red">مباشر الآن</span>' : '<span class="tag gray">غير مباشر</span>'}</td>
          <td>
            <div class="row-actions">
              <button class="mini-btn" type="button" data-toggle-live="${escapeHtml(stream.id)}" title="${live ? 'إيقاف البث المباشر' : 'تشغيل كبث مباشر'}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg>
              </button>
              <button class="mini-btn" type="button" data-edit-stream="${escapeHtml(stream.id)}" title="تعديل">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              </button>
              <button class="mini-btn danger" type="button" data-delete-stream="${escapeHtml(stream.id)}" title="حذف">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
              </button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

function openStreamForm(stream = null) {
  $('#streamForm').reset();
  $('#st-id').value = stream ? stream.id : '';
  $('#streamFormTitle').textContent = stream ? 'تعديل البث' : 'إضافة بث';

  if (stream) {
    $('#st-title').value = stream.title || '';
    $('#st-platform').value = stream.platform || 'other';
    $('#st-channel').value = stream.channel || '';
    $('#st-url').value = stream.url || '';
    $('#st-live').checked = Boolean(stream.live);
  }

  $('#streamFormModal').hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#st-title').focus(), 50);
}

function closeStreamForm() {
  $('#streamFormModal').hidden = true;
  document.body.style.overflow = '';
}

function streamPayload() {
  return {
    title: $('#st-title').value.trim(),
    platform: $('#st-platform').value,
    channel: $('#st-channel').value.trim(),
    url: $('#st-url').value.trim(),
    live: $('#st-live').checked
  };
}

async function saveStream(event) {
  event.preventDefault();
  const id = $('#st-id').value;
  const payload = streamPayload();

  if (!payload.title) {
    toast('اكتب اسم البث', 'error');
    return;
  }
  if (!/^https?:\/\/.+/i.test(payload.url)) {
    toast('اكتب رابط بث صحيح يبدأ بـ http', 'error');
    return;
  }

  const btn = $('#streamSaveBtn');
  btn.disabled = true;
  try {
    if (id) {
      await api(`/api/streams/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      toast('تم تحديث البث');
    } else {
      await api('/api/streams', { method: 'POST', body: JSON.stringify(payload) });
      toast('تمت إضافة البث');
    }
    closeStreamForm();
    await loadStreams();
  } catch (err) {
    toast('صار خطأ: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteStream(id) {
  const stream = streams.find((s) => s.id === id);
  if (!stream) return;
  if (!confirm(`متأكد تبي تحذف بث "${stream.title}"؟`)) return;
  try {
    await api(`/api/streams/${id}`, { method: 'DELETE' });
    streams = streams.filter((s) => s.id !== id);
    renderStreams();
    toast('تم حذف البث');
  } catch (err) {
    toast('تعذر الحذف: ' + err.message, 'error');
  }
}

async function toggleStreamLive(id) {
  const stream = streams.find((s) => s.id === id);
  if (!stream) return;
  const payload = {
    title: stream.title,
    platform: stream.platform,
    channel: stream.channel,
    url: stream.url,
    live: !stream.live
  };
  try {
    const updated = await api(`/api/streams/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    const index = streams.findIndex((s) => s.id === id);
    if (index !== -1) streams[index] = updated;
    renderStreams();
    toast(updated.live ? 'تم تشغيل البث المباشر' : 'تم إيقاف البث المباشر');
  } catch (err) {
    toast('تعذر التحديث: ' + err.message, 'error');
  }
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

const SETTINGS_FIELDS = [
  'name',
  'serverName',
  'discord',
  'discordLabel',
  'phone',
  'currency',
  'hoursAr',
  'hoursEn',
  'taglineAr',
  'taglineEn',
  'aboutAr',
  'aboutEn',
  'heroImage'
];

const SETTINGS_IDS = {
  name: 's-name',
  serverName: 's-server',
  discord: 's-discord',
  discordLabel: 's-discordLabel',
  phone: 's-phone',
  currency: 's-currency',
  hoursAr: 's-hoursAr',
  hoursEn: 's-hoursEn',
  taglineAr: 's-taglineAr',
  taglineEn: 's-taglineEn',
  aboutAr: 's-aboutAr',
  aboutEn: 's-aboutEn',
  heroImage: 's-heroImage'
};

function fillSettingsForm() {
  for (const key of SETTINGS_FIELDS) {
    const el = document.getElementById(SETTINGS_IDS[key]);
    if (el) el.value = settings[key] || '';
  }
  updatePreview('#s-heroImage', '#heroPreview');
}

async function saveSettings(event) {
  event.preventDefault();
  const payload = {};
  for (const key of SETTINGS_FIELDS) {
    const el = document.getElementById(SETTINGS_IDS[key]);
    if (el) payload[key] = el.value;
  }
  try {
    settings = await api('/api/settings', { method: 'PUT', body: JSON.stringify(payload) });
    toast('تم حفظ الإعدادات');
    applyBrand(settings.name);
    updatePreview('#s-heroImage', '#heroPreview');
  } catch (err) {
    toast('تعذر الحفظ: ' + err.message, 'error');
  }
}

/* ------------------------------------------------------------------ */
/* Job applications                                                    */
/* ------------------------------------------------------------------ */

function formatAppDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ar', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  } catch (_) {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function appField(label, value) {
  if (!value) return '';
  return `<div class="app-field"><span>${label}</span><p>${escapeHtml(value)}</p></div>`;
}

const PLAYTIME_LABELS = {
  lt2: 'أقل من ساعتين',
  '2-4': '2 - 4 ساعات',
  '4-6': '4 - 6 ساعات',
  gt6: 'أكثر من 6 ساعات'
};
const EXPERIENCE_LABELS = { yes: 'خبرة سابقة', no: 'أول تجربة' };
const SHIFT_LABELS = { morning: 'صباحية', evening: 'مسائية', flexible: 'حسب الحاجة' };

function appLabel(map, value) {
  if (!value) return '';
  return map[value] || value;
}

function renderApplications() {
  const open = applications.open !== false;
  const items = Array.isArray(applications.items) ? applications.items : [];

  const tag = $('#appsStateTag');
  tag.textContent = open ? 'التقديم مفتوح' : 'التقديم مقفول';
  tag.className = `tag ${open ? 'green' : 'gray'}`;

  $('#appsStateText').textContent = open
    ? 'الاستمارة ظاهرة للاعبين في صفحة التوظيف.'
    : 'الاستمارة مخفية، واللاعبون يشوفون رسالة أن التقديم مقفول.';

  const toggle = $('#appsToggleBtn');
  toggle.textContent = open ? 'إيقاف التقديم' : 'فتح التقديم';
  toggle.className = `btn btn-lg ${open ? 'btn-danger' : 'btn-primary'}`;

  $('#appsCountText').textContent = `${items.length} طلب`;
  $('#appsEmpty').hidden = items.length > 0;

  $('#appsList').innerHTML = items
    .map((item) => {
      const initial = escapeHtml((item.name || '?').trim().charAt(0).toUpperCase() || '?');
      const discord = escapeHtml(String(item.discord || '').replace(/^@/, ''));
      const playtime = appLabel(PLAYTIME_LABELS, item.playtime);
      const experience = appLabel(EXPERIENCE_LABELS, item.experience);
      const shift = appLabel(SHIFT_LABELS, item.availability);
      const accepted = item.status === 'accepted';
      const rejected = item.status === 'rejected';
      const dmFailed = item.dmStatus === 'failed';
      const announceFailed = item.announceStatus === 'failed';
      const rejectDmFailed = item.rejectDmStatus === 'failed';
      const needsRetry = accepted && (item.dmStatus !== 'sent' || item.announceStatus !== 'sent');
      const statusTag = accepted
        ? '<span class="tag green">مقبول</span>'
        : rejected
        ? '<span class="tag red">مرفوض</span>'
        : '<span class="tag gray">بانتظار المراجعة</span>';
      const acceptBtn =
        accepted && !needsRetry
          ? '<span class="tag green app-accepted-mark">تم القبول ✓</span>'
          : `<button class="btn btn-primary btn-sm app-accept-btn" type="button" data-accept-app="${escapeHtml(item.id)}">${accepted ? 'إعادة محاولة الإرسال' : 'قبول المتقدم'}</button>`;
      const rejectBtn = rejected
        ? rejectDmFailed
          ? `<button class="btn btn-danger btn-sm" type="button" data-reject-app="${escapeHtml(item.id)}">إعادة إرسال رسالة الرفض</button>`
          : '<span class="tag red app-accepted-mark">تم الرفض ✕</span>'
        : !accepted
        ? `<button class="btn btn-danger btn-sm app-reject-btn" type="button" data-reject-app="${escapeHtml(item.id)}">رفض المتقدم</button>`
        : '';
      const inviteNote =
        (accepted
          ? `<div class="app-note ok">تم القبول من قبل: ${escapeHtml((item.acceptedBy && item.acceptedBy.name) || '—')}</div>`
          : '') +
        (rejected
          ? `<div class="app-note">تم الرفض من قبل: ${escapeHtml((item.rejectedBy && item.rejectedBy.name) || '—')}${item.rejectDmStatus === 'sent' ? ' — وصلته رسالة الرفض بالخاص' : ''}</div>`
          : '');
      const errorNote =
        (announceFailed ? `<div class="app-note err">ما نزل إعلان القبول: ${escapeHtml(item.announceError)}</div>` : '') +
        (dmFailed
          ? `<div class="app-note err">ما وصلت رسالة الخاص: ${escapeHtml(item.dmError)}${item.inviteCode ? ` — أرسل الرابط يدوياً: <span dir="ltr">https://discord.gg/${escapeHtml(item.inviteCode)}</span>` : ''}</div>`
          : '') +
        (rejected && rejectDmFailed
          ? `<div class="app-note err">ما وصلت رسالة الرفض في الخاص: ${escapeHtml(item.rejectDmError || '')}</div>`
          : '');
      const missingIdNote = !item.discordId
        ? '<div class="app-note warn">طلب قديم بدون حساب ديسكورد، ما ينقبل من هنا.</div>'
        : '';

      return `
        <article class="app-item${accepted ? ' is-accepted' : ''}">
          <div class="app-item-head">
            <div class="app-identity">
              <span class="app-avatar">${initial}</span>
              <div>
                <strong>${escapeHtml(item.name || 'بدون اسم')}</strong>
                <small dir="ltr">@${discord}</small>
              </div>
            </div>
            <div class="app-item-actions">
              ${statusTag}
              <span class="app-date">${escapeHtml(formatAppDate(item.createdAt))}</span>
              <button class="mini-btn danger" type="button" data-delete-app="${escapeHtml(item.id)}" title="حذف الطلب">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
              </button>
            </div>
          </div>

          <div class="app-meta">
            ${item.age ? `<span class="pill-tag">العمر: ${escapeHtml(item.age)}</span>` : ''}
            ${playtime ? `<span class="pill-tag">${escapeHtml(playtime)}</span>` : ''}
            ${shift ? `<span class="pill-tag">${escapeHtml(shift)}</span>` : ''}
            ${item.discordId ? `<span class="pill-tag" dir="ltr">ID: ${escapeHtml(item.discordId)}</span>` : ''}
            ${item.contact ? `<span class="pill-tag" dir="ltr">${escapeHtml(item.contact)}</span>` : ''}
          </div>

          <div class="app-fields">
            ${appField('الخبرة', experience)}
            ${appField('سبب التقديم', item.why)}
            ${appField('المهارات', item.skills)}
            ${appField('موقف العميل', item.scenario)}
            ${appField('نبذة', item.about)}
          </div>

          ${missingIdNote}
          ${inviteNote}
          ${errorNote}

          <div class="app-actions-foot">
            ${acceptBtn}
            ${rejectBtn}
          </div>
        </article>`;
    })
    .join('');
}

async function loadApplications() {
  try {
    applications = await api('/api/applications');
  } catch (err) {
    toast('تعذر تحميل الطلبات: ' + err.message, 'error');
    applications = { open: true, items: [] };
  }
  renderApplications();
}

async function toggleApplications() {
  const btn = $('#appsToggleBtn');
  const next = !(applications.open !== false);
  btn.disabled = true;
  try {
    const result = await api('/api/applications/status', {
      method: 'PUT',
      body: JSON.stringify({ open: next })
    });
    applications.open = Boolean(result.open);
    renderApplications();
    toast(applications.open ? 'تم فتح التقديم' : 'تم إيقاف التقديم');
  } catch (err) {
    toast('تعذر تغيير الحالة: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

async function deleteApplication(id) {
  if (!confirm('متأكد تبي تحذف هذا الطلب؟')) return;
  try {
    await api(`/api/applications/${id}`, { method: 'DELETE' });
    applications.items = (applications.items || []).filter((item) => item.id !== id);
    renderApplications();
    toast('تم حذف الطلب');
  } catch (err) {
    toast('تعذر الحذف: ' + err.message, 'error');
  }
}

async function acceptApplication(id, btn) {
  const item = (applications.items || []).find((a) => a.id === id);
  if (!item) return;
  if (!item.discordId) {
    toast('الطلب ما فيه حساب ديسكورد', 'error');
    return;
  }
  if (!confirm(`قبول "${item.name || 'المتقدم'}"؟ بينزل إعلان القبول ويوصله رابط الدخول بالخاص.`)) return;

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'جاري الإرسال...';
  }
  try {
    const result = await api(`/api/applications/${id}/accept`, { method: 'POST' });
    const updated = result.item;
    applications.items = (applications.items || []).map((a) => (a.id === id ? updated : a));
    renderApplications();
    const allSent = updated.dmStatus === 'sent' && updated.announceStatus === 'sent';
    toast(allSent ? 'تم القبول ونزل الإعلان ✓' : 'تم القبول، لكن فيه إرسال فشل (شوف الطلب)', allSent ? 'success' : 'error');
  } catch (err) {
    toast(err.message || 'صار خطأ', 'error');
    await loadApplications();
  }
}

async function rejectApplication(id, btn) {
  const item = (applications.items || []).find((a) => a.id === id);
  if (!item) return;
  if (!confirm(`رفض طلب "${item.name || 'المتقدم'}"؟ بينرسل له رسالة رفض بالخاص.`)) return;

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'جاري الرفض...';
  }
  try {
    const result = await api(`/api/applications/${id}/reject`, { method: 'POST' });
    const updated = result.item;
    applications.items = (applications.items || []).map((a) => (a.id === id ? updated : a));
    renderApplications();
    toast(updated.rejectDmStatus === 'sent' ? 'تم الرفض وأرسلت رسالة الخاص ✓' : 'تم رفض الطلب (ما وصلته رسالة الخاص)', updated.rejectDmStatus === 'sent' ? 'success' : 'error');
  } catch (err) {
    toast(err.message || 'صار خطأ', 'error');
    await loadApplications();
  }
}

/* ------------------------------------------------------------------ */
/* Image upload + preview                                              */
/* ------------------------------------------------------------------ */

function updatePreview(inputSel, previewSel) {
  const value = $(inputSel).value.trim();
  const preview = $(previewSel);
  const img = preview.querySelector('img');
  if (value) {
    img.src = value;
    preview.hidden = false;
  } else {
    preview.hidden = true;
    img.removeAttribute('src');
  }
}

function bindUpload(fileSel, inputSel, previewSel) {
  const fileInput = $(fileSel);
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    try {
      fileInput.disabled = true;
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'upload_failed');
      $(inputSel).value = data.url;
      updatePreview(inputSel, previewSel);
      toast('تم رفع الصورة');
    } catch (err) {
      toast('فشل رفع الصورة: ' + err.message, 'error');
    } finally {
      fileInput.disabled = false;
      fileInput.value = '';
    }
  });
}

/* ------------------------------------------------------------------ */
/* Wiring                                                              */
/* ------------------------------------------------------------------ */

function wireAdmin() {
  // nav
  const titles = {
    cars: ['السيارات', 'أضف وعدّل سيارات المعرض'],
    streams: ['البثوث', 'أضف وعدّل قنوات البث الظاهرة في الموقع'],
    applications: ['التقديمات', 'افتح أو اقفل التقديم وراجع طلبات اللاعبين'],
    settings: ['إعدادات الموقع', 'بيانات التواصل والمحتوى العام']
  };
  $$('.admin-nav-item[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      $$('.admin-nav-item[data-view]').forEach((b) => b.classList.toggle('is-active', b === btn));
      $('#view-cars').hidden = view !== 'cars';
      $('#view-streams').hidden = view !== 'streams';
      $('#view-applications').hidden = view !== 'applications';
      $('#view-settings').hidden = view !== 'settings';
      $('#adminTitle').textContent = titles[view][0];
      $('#adminSubtitle').textContent = titles[view][1];
      if (view === 'streams') loadStreams();
      if (view === 'applications') loadApplications();
    });
  });

  // applications
  $('#appsToggleBtn').addEventListener('click', toggleApplications);
  $('#appsRefreshBtn').addEventListener('click', loadApplications);
  $('#appsPanelBtn').addEventListener('click', async () => {
    try {
      await api('/api/applications/panel', { method: 'POST' });
      toast('نزلت أزرار التقديم في الديسكورد');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
  $('#appsList').addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-app]');
    const acceptBtn = e.target.closest('[data-accept-app]');
    const rejectBtn = e.target.closest('[data-reject-app]');
    if (acceptBtn) acceptApplication(acceptBtn.dataset.acceptApp, acceptBtn);
    if (rejectBtn) rejectApplication(rejectBtn.dataset.rejectApp, rejectBtn);
    if (delBtn) deleteApplication(delBtn.dataset.deleteApp);
  });

  // streams
  $('#addStreamBtn').addEventListener('click', () => openStreamForm());
  $('#streamForm').addEventListener('submit', saveStream);
  $$('[data-close-stream]').forEach((el) => el.addEventListener('click', closeStreamForm));
  $('#streamsTableBody').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-stream]');
    const delBtn = e.target.closest('[data-delete-stream]');
    const liveBtn = e.target.closest('[data-toggle-live]');
    if (editBtn) {
      const stream = streams.find((s) => s.id === editBtn.dataset.editStream);
      if (stream) openStreamForm(stream);
    }
    if (delBtn) deleteStream(delBtn.dataset.deleteStream);
    if (liveBtn) toggleStreamLive(liveBtn.dataset.toggleLive);
  });

  // logout
  $('#logoutBtn').addEventListener('click', logout);

  // add car
  $('#addCarBtn').addEventListener('click', () => openCarForm());

  // table actions
  $('#carsTableBody').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit]');
    const delBtn = e.target.closest('[data-delete]');
    if (editBtn) {
      const car = cars.find((c) => c.id === editBtn.dataset.edit);
      if (car) openCarForm(car);
    }
    if (delBtn) deleteCar(delBtn.dataset.delete);
  });

  // car form
  $('#carForm').addEventListener('submit', saveCar);
  $$('[data-close-form]').forEach((el) => el.addEventListener('click', closeCarForm));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#carFormModal').hidden) closeCarForm();
    if (e.key === 'Escape' && !$('#streamFormModal').hidden) closeStreamForm();
  });

  // settings
  $('#settingsForm').addEventListener('submit', saveSettings);

  // previews on typing
  $('#f-image').addEventListener('input', () => updatePreview('#f-image', '#carPreview'));
  $('#s-heroImage').addEventListener('input', () => updatePreview('#s-heroImage', '#heroPreview'));

  // uploads
  bindUpload('#f-file', '#f-image', '#carPreview');
  bindUpload('#s-heroFile', '#s-heroImage', '#heroPreview');

  // broken thumbnails
  document.addEventListener(
    'error',
    (e) => {
      if (e.target instanceof HTMLImageElement && e.target.classList.contains('car-thumb')) {
        e.target.style.opacity = '0.15';
      }
    },
    true
  );
}

init();
