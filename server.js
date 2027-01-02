/**
 * NEXT CHAPTER MOTORS - server
 * Express + Discord OAuth2 + JSON storage + image uploads
 */
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const store = require('./lib/cloud-store');
const roles = require('./lib/discord-roles');
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const PUBLIC_DIR = path.join(ROOT, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

for (const dir of [DATA_DIR, UPLOAD_DIR]) fs.mkdirSync(dir, { recursive: true });

const CARS_FILE = path.join(DATA_DIR, 'cars.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const ADMINS_FILE = path.join(DATA_DIR, 'admins.json');
const APPLICATIONS_FILE = path.join(DATA_DIR, 'applications.json');
const STREAMS_FILE = path.join(DATA_DIR, 'streams.json');

/* ------------------------------------------------------------------ */
/* Storage helpers                                                     */
/* ------------------------------------------------------------------ */

function readJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (err) {
    console.error('readJSON failed:', file, err.message);
    return fallback;
  }
}

function writeJSONLocal(file, value) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

async function writeJSON(file, value) {
  writeJSONLocal(file, value);
  if (!store.enabled) return;
  try {
    await store.saveJSON(path.relative(ROOT, file).replace(/\\/g, '/'), value);
  } catch (err) {
    console.error('[github-sync] save failed:', err.message);
  }
}

const DEFAULT_SETTINGS = {
  name: 'NEXT CHAPTER MOTORS',
  serverName: 'OUT LAW',
  discord: 'https://discord.gg/0lrp',
  discordLabel: 'discord.gg/0lrp',
  phone: '',
  hoursAr: 'يومياً من 4 العصر إلى 2 بعد منتصف الليل',
  hoursEn: 'Daily 4 PM - 2 AM (server time)',
  currency: '$',
  taglineAr: 'أفخم السيارات في سيرفر OUT LAW',
  taglineEn: 'The finest rides on the OUT LAW server',
  aboutAr: 'معرض NEXT CHAPTER MOTORS متخصص في بيع السيارات النادرة والفخمة داخل سيرفر OUT LAW. نختار لك كل سيارة بعناية، ونوفر لك ضمان، توصيل داخل السيرفر، وأسعار قابلة للتفاوض.',
  aboutEn: 'NEXT CHAPTER MOTORS specializes in rare and luxury vehicles on the OUT LAW server. Every car is hand-picked, backed by a warranty, delivered in-game, and the price is always negotiable.',
  heroImage: ''
};

/* ------------------------------------------------------------------ */
/* Job applications                                                    */
/* ------------------------------------------------------------------ */

const DEFAULT_APPLICATIONS = Object.freeze({ open: true, items: Object.freeze([]) });

function readApplications() {
  const data = readJSON(APPLICATIONS_FILE, DEFAULT_APPLICATIONS);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { open: true, items: [] };
  }
  return {
    open: data.open !== false,
    items: Array.isArray(data.items) ? [...data.items] : [],
    panel: data.panel || null
  };
}

// Read-modify-write a single application without awaiting in between, so a slow
// Discord call can never overwrite applications submitted in the meantime.
async function updateApplication(id, patch) {
  const data = readApplications();
  const item = data.items.find((a) => a.id === id);
  if (!item) return null;
  Object.assign(item, patch);
  await writeJSON(APPLICATIONS_FILE, data);
  return item;
}

// Express 4 does not catch rejected promises by itself.
const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function cleanText(value, max) {
  return String(value == null ? '' : value)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

const SEED_CARS = [
  {
    name: 'Zentorno',
    category: 'a',
    price: 1950000,
    speed: 342,
    accel: 98,
    seats: 2,
    image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1200&q=80',
    featured: true,
    sold: false,
    stock: 1,
    descAr: 'سوبر كار إيطالية وحش على الطريق، أسرع انطلاقة في المعرض وشكل يخطف الأنظار.',
    descEn: 'An Italian hypercar monster. Fastest launch in the showroom and a head-turning look.'
  },
  {
    name: 'Adder',
    category: 'a',
    price: 2200000,
    speed: 350,
    accel: 96,
    seats: 2,
    image: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80',
    featured: true,
    sold: false,
    stock: 1,
    descAr: 'سيارة النخبة، أعلى سرعة نهائية في السيرفر. للي يحب يكون الأول دائماً.',
    descEn: 'The elite choice with the highest top speed on the server. For those who always come first.'
  },
  {
    name: 'Sultan RS',
    category: 'b',
    price: 780000,
    speed: 290,
    accel: 88,
    seats: 4,
    image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1200&q=80',
    featured: true,
    sold: false,
    stock: 3,
    descAr: 'الأسطورة اليابانية، أربع مقاعد وأداء رياضي. الخيار الأول لأغلب اللاعبين.',
    descEn: 'The Japanese legend. Four seats with serious performance. A fan favorite.'
  },
  {
    name: 'Elegy RH8',
    category: 'b',
    price: 690000,
    speed: 282,
    accel: 90,
    seats: 2,
    image: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1200&q=80',
    featured: false,
    sold: false,
    stock: 2,
    descAr: 'توازن مثالي بين السعر والأداء، سيارة الدريفت المفضلة في السيرفر.',
    descEn: 'Perfect balance of price and performance. The server favorite for drifting.'
  },
  {
    name: 'Dominator',
    category: 'b',
    price: 520000,
    speed: 268,
    accel: 84,
    seats: 2,
    image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1200&q=80',
    featured: false,
    sold: false,
    stock: 4,
    descAr: 'عضلات أمريكية بصوت يزلزل الشارع. بداية قوية لأي لاعب جديد.',
    descEn: 'American muscle with a street-shaking sound. A strong start for any new player.'
  },
  {
    name: 'Insurgent',
    category: 'a',
    price: 1450000,
    speed: 250,
    accel: 74,
    seats: 6,
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=80',
    featured: true,
    sold: false,
    stock: 1,
    descAr: 'مدرعة السيرفر، ست مقاعد وحماية كاملة. الأولوية للأمان في كل مهمة.',
    descEn: 'The server tank. Six seats and full protection. Safety first on every job.'
  },
  {
    name: 'Nightshark',
    category: 'a',
    price: 1120000,
    speed: 244,
    accel: 70,
    seats: 4,
    image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80',
    featured: false,
    sold: true,
    stock: 0,
    descAr: 'دفع رباعي مصفح، يمشي في كل الطرق ويوصل بأمان. نسخة محدودة.',
    descEn: 'Armored 4x4 that handles any road and gets you home safe. Limited release.'
  },
  {
    name: 'Cognoscenti',
    category: 'b',
    price: 860000,
    speed: 240,
    accel: 72,
    seats: 4,
    image: 'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1200&q=80',
    featured: false,
    sold: false,
    stock: 2,
    descAr: 'فخامة رجال الأعمال، هدوء وأناقة. مثالية لمقابلات العمل والرول بلاي الراقي.',
    descEn: 'Executive luxury with calm and class. Perfect for business meetings and high-end RP.'
  },
  {
    name: 'Bati 801',
    category: 'c',
    price: 310000,
    speed: 265,
    accel: 92,
    seats: 2,
    image: 'https://images.unsplash.com/photo-1558981359-219d6364c9c8?auto=format&fit=crop&w=1200&q=80',
    featured: false,
    sold: false,
    stock: 5,
    descAr: 'أسرع دباب في المعرض، خفيف وسريع. للهروب من الشرطة بستايل.',
    descEn: 'The fastest bike in stock. Light, quick, and stylish for outrunning the cops.'
  }
];

/* ------------------------------------------------------------------ */
/* Bootstrap data                                                      */
/* ------------------------------------------------------------------ */

function bootstrap() {
  if (!fs.existsSync(CARS_FILE)) {
    const cars = SEED_CARS.map((car) => ({
      id: crypto.randomUUID(),
      ...car,
      createdAt: new Date().toISOString()
    }));
    writeJSONLocal(CARS_FILE, cars);
  }
  if (!fs.existsSync(SETTINGS_FILE)) {
    writeJSONLocal(SETTINGS_FILE, DEFAULT_SETTINGS);
  }
  if (!fs.existsSync(APPLICATIONS_FILE)) {
    writeJSONLocal(APPLICATIONS_FILE, DEFAULT_APPLICATIONS);
  }
  if (!fs.existsSync(path.join(UPLOAD_DIR, '.gitkeep'))) {
    fs.writeFileSync(path.join(UPLOAD_DIR, '.gitkeep'), '');
  }
}

/* ------------------------------------------------------------------ */
/* Discord auth helpers                                                */
/* ------------------------------------------------------------------ */

const discordConfigured = Boolean(
  process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET
);

function adminIds() {
  const fromEnv = (process.env.ADMIN_IDS || '')
    .split(/[\s,]+/)
    .map((id) => id.trim())
    .filter(Boolean);
  const stored = readJSON(ADMINS_FILE, []);
  return [...new Set([...fromEnv, ...stored])];
}

function isAdminUser(user) {
  if (!user) return false;
  return adminIds().includes(String(user.id));
}

/**
 * Admin check used by every /api request.
 * - Role mode: asks Discord (cached) whether the member still has the role.
 * - Legacy mode: ADMIN_IDS / data/admins.json.
 */
async function resolveIsAdmin(req) {
  const user = req.session.user;
  if (!user) return false;

  if (!roles.enabled) return isAdminUser(user);

  if (!req.session.discordToken) return false;
  try {
    return await roles.isMemberWithRole(req.session.discordToken, user.id);
  } catch (err) {
    console.error('[auth] role check failed:', err.message);
    return false;
  }
}

function baseUrl(req) {
  return (
    process.env.BASE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    `${req.protocol}://${req.get('host')}`
  ).replace(/\/$/, '');
}

function redirectUri(req) {
  return process.env.DISCORD_REDIRECT_URI || `${baseUrl(req)}/auth/discord/callback`;
}

/* ------------------------------------------------------------------ */
/* Middleware                                                          */
/* ------------------------------------------------------------------ */

app.set('trust proxy', 1);
/* Discord buttons (open / close applications) ------------------------- */

let dataLoaded = !store.enabled;

function panelMessage(open) {
  return {
    embeds: [
      {
        title: 'لوحة التقديم | NEXT CHAPTER MOTORS',
        description: open ? '🟢 التقديم **مفتوح** الآن' : '🔴 التقديم **مقفول** الآن',
        color: open ? 0x57c98d : 0xe34856
      }
    ],
    components: [
      {
        type: 1,
        components: [
          { type: 2, style: 3, label: 'فتح التقديم', custom_id: 'apps_open', disabled: open },
          { type: 2, style: 4, label: 'قفل التقديم', custom_id: 'apps_close', disabled: !open }
        ]
      }
    ],
    allowed_mentions: { parse: [] }
  };
}

function validSignature(req) {
  const key = (process.env.DISCORD_PUBLIC_KEY || '').trim();
  const signature = req.get('x-signature-ed25519');
  const timestamp = req.get('x-signature-timestamp');
  if (!key || !signature || !timestamp || !Buffer.isBuffer(req.body)) return false;
  try {
    const publicKey = crypto.createPublicKey({
      key: Buffer.from(`302a300506032b6570032100${key}`, 'hex'),
      format: 'der',
      type: 'spki'
    });
    return crypto.verify(null, Buffer.concat([Buffer.from(timestamp), req.body]), publicKey, Buffer.from(signature, 'hex'));
  } catch (_) {
    return false;
  }
}

function canControl(member) {
  if (!member || !member.user) return false;
  // Server administrators always may.
  if ((BigInt(member.permissions || '0') & 8n) === 8n) return true;
  const roleId = (process.env.DISCORD_ADMIN_ROLE_ID || '').trim();
  if (roles.enabled) return (member.roles || []).includes(roleId);
  return adminIds().includes(String(member.user.id));
}

function reviewButtons(id, item, busy = false) {
  const decided = item && (item.status === 'accepted' || item.status === 'rejected');
  return [
    {
      type: 1,
      components: [
        { type: 2, style: 3, label: 'قبول', emoji: { name: '✅' }, custom_id: `app_accept:${id}`, disabled: Boolean(decided || busy) },
        { type: 2, style: 4, label: 'رفض', emoji: { name: '❌' }, custom_id: `app_reject:${id}`, disabled: Boolean(decided || busy) }
      ]
    }
  ];
}

async function sendInteractionFollowup(interaction, content) {
  try {
    const appId = process.env.DISCORD_CLIENT_ID || interaction.application_id;
    await fetch(`${roles.apiBase}/webhooks/${encodeURIComponent(appId)}/${encodeURIComponent(interaction.token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: String(content).slice(0, 1900), flags: 64 }),
      signal: AbortSignal.timeout(8000)
    });
  } catch (err) {
    console.error('[interactions] followup failed:', err.message);
  }
}

app.post('/discord/interactions', express.raw({ type: 'application/json' }), (req, res) => {
  if (!validSignature(req)) return res.status(401).send('invalid signature');
  let body;
  try {
    body = JSON.parse(req.body.toString('utf8'));
  } catch (_) {
    return res.status(400).end();
  }
  if (body.type === 1) return res.json({ type: 1 }); // Discord ping

  const customId = (body.data && body.data.custom_id) || '';
  if (body.type !== 3) return res.status(400).end();

  const reply = (content) => res.json({ type: 4, data: { content, flags: 64 } });

  // Accept / reject buttons on a job application card.
  const reviewMatch = customId.match(/^app_(accept|reject):([a-zA-Z0-9-]+)$/);
  if (reviewMatch) {
    if (!canControl(body.member)) return reply('ما عندك صلاحية تتحكم بطلبات التقديم.');
    if (!dataLoaded) return reply('السيرفر توه يشتغل، اضغط الزر مرة ثانية بعد ثواني.');

    const action = reviewMatch[1]; // 'accept' | 'reject'
    const appId = reviewMatch[2];
    const u = body.member.user || {};
    const actor = {
      id: u.id,
      name: body.member.nick || u.global_name || u.username,
      username: u.username
    };
    const channelId = body.message && body.message.channel_id;
    const messageId = body.message && body.message.id;
    const item = readApplications().items.find((a) => a.id === appId);
    if (!item) return reply('الطلب غير موجود (يمكن انحذف).');

    if (action === 'reject' && item.status === 'accepted') {
      return reply('هذا الطلب مقبول بالفعل وما ينرفض بعد القبول. إذا تبي تغيّر قراره احذفه من لوحة الإدارة.');
    }

    // Acknowledge immediately (Discord 3s limit) and disable buttons while processing.
    res.json({ type: 7, data: reviewMessagePayload({ ...item, __busy: true }, action === 'accept' ? '⏳ جاري تنفيذ القبول...' : '⏳ جاري تنفيذ الرفض...') });

    (async () => {
      try {
        const updated = action === 'accept' ? await processAccept(appId, actor) : await processReject(appId, actor);
        if (channelId && messageId && (!updated.reviewMessage || updated.reviewMessage.messageId !== messageId)) {
          await patchReviewMessage(channelId, messageId, updated).catch(() => {});
        }
        const dmOk = updated.dmStatus === 'sent';
        const rDmOk = updated.rejectDmStatus === 'sent';
        let note = action === 'accept'
          ? dmOk
            ? '✅ تم قبول الطلب، نزل إعلانه ووصله رابط الدخول بالخاص.'
            : `⚠️ تم قبول الطلب لكن ما وصلت رسالة الخاص (${updated.dmError || 'غير معروف'}). أرسل له الرابط يدوياً من لوحة الإدارة.`
          : rDmOk
          ? '✅ تم رفض الطلب ووصلته رسالة الرفض بالخاص.'
          : `⚠️ تم رفض الطلب لكن ما وصلته رسالة الخاص (${updated.rejectDmError || 'غير معروف'}).`;
        if (action === 'accept' && updated.announceStatus !== 'sent') {
          note += '\nملاحظة: ما نزل إعلان القبول في الروم (تقدر تعيد المحاولة).';
        }
        await sendInteractionFollowup(body, note);
      } catch (err) {
        const fresh = readApplications().items.find((a) => a.id === appId);
        if (fresh && channelId && messageId) {
          await patchReviewMessage(channelId, messageId, fresh).catch(() => {});
        }
        await sendInteractionFollowup(body, 'تعذر تنفيذ الإجراء: ' + (err.message || 'صار خطأ'));
      }
    })();
    return;
  }

  if (!['apps_open', 'apps_close'].includes(customId)) return res.status(400).end();
  if (!canControl(body.member)) return reply('ما عندك صلاحية تتحكم بالتقديم.');
  if (!dataLoaded) return reply('السيرفر توه يشتغل، اضغط الزر مرة ثانية بعد ثواني.');

  const data = readApplications();
  data.open = customId === 'apps_open';
  // Not awaited: Discord expects an answer within 3 seconds.
  writeJSON(APPLICATIONS_FILE, data).catch((err) => console.error('[panel] save failed:', err.message));
  res.json({ type: 7, data: panelMessage(data.open) });
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'ncm.sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);

app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

// Hold API/login requests until data is restored from GitHub (see start()).
let dataReady = Promise.resolve();
app.use(['/api', '/auth'], (req, res, next) => {
  dataReady.then(() => next());
});

function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'not_logged_in' });
  resolveIsAdmin(req)
    .then((ok) => {
      if (!ok) return res.status(403).json({ error: 'not_admin' });
      next();
    })
    .catch(next);
}

/* ------------------------------------------------------------------ */
/* Auth routes                                                         */
/* ------------------------------------------------------------------ */

app.get('/auth/discord', (req, res) => {
  const target = req.query.to === 'careers' ? '/careers' : '/admin';
  if (!discordConfigured) return res.redirect(`${target}?error=config`);
  req.session.oauthTarget = target;
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    response_type: 'code',
    redirect_uri: redirectUri(req),
    // Applicants only need to prove who they are.
    scope: target === '/careers' ? 'identify' : roles.scope,
    state
  });
  res.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
});

app.get('/auth/discord/callback', async (req, res) => {
  const target = req.session.oauthTarget === '/careers' ? '/careers' : '/admin';
  try {
    const { code, state } = req.query;
    if (!discordConfigured) return res.redirect(`${target}?error=config`);
    if (!state || state !== req.session.oauthState) {
      return res.redirect(`${target}?error=state`);
    }
    req.session.oauthState = null;

    const tokenRes = await fetch(`${roles.apiBase}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: String(code),
        redirect_uri: redirectUri(req)
      })
    });
    if (!tokenRes.ok) {
      console.error('token exchange failed', await tokenRes.text());
      return res.redirect(`${target}?error=token`);
    }
    const token = await tokenRes.json();

    const userRes = await fetch(`${roles.apiBase}/users/@me`, {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    if (!userRes.ok) return res.redirect(`${target}?error=user`);
    const profile = await userRes.json();

    const user = {
      id: profile.id,
      username: profile.username,
      name: profile.global_name || profile.username,
      avatar: profile.avatar
        ? `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png?size=128`
        : null
    };

    // Applicant login is kept apart from the admin session, and must never
    // trigger the "first user becomes admin" rule below.
    if (target === '/careers') {
      req.session.applicant = user;
      return res.redirect('/careers#application');
    }

    if (roles.enabled) {
      // Needed to re-check the member's roles on later requests.
      req.session.discordToken = token.access_token;
      try {
        await roles.isMemberWithRole(token.access_token, user.id);
      } catch (err) {
        if (err.code === 401 || err.code === 403) {
          req.session.user = user;
          return res.redirect('/admin?error=scope');
        }
        console.error('[auth] role check on login failed:', err.message);
      }
    } else {
      // Legacy mode: first user ever to log in becomes admin automatically.
      const stored = readJSON(ADMINS_FILE, []);
      const configured = adminIds();
      if (configured.length === 0 && stored.length === 0) {
        await writeJSON(ADMINS_FILE, [user.id]);
        console.log(`[auth] ${user.name} (${user.id}) claimed admin (no ADMIN_IDS set)`);
      }
    }

    req.session.user = user;
    res.redirect('/admin');
  } catch (err) {
    console.error('discord callback error', err);
    res.redirect(`${target}?error=unknown`);
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', async (req, res) => {
  const user = req.session.user || null;
  const isAdmin = user ? await resolveIsAdmin(req) : false;
  res.json({
    user,
    isAdmin,
    configured: discordConfigured,
    roleBased: roles.enabled
  });
});

function applicantOf(req) {
  return req.session.applicant || req.session.user || null;
}

app.get('/api/applicant', (req, res) => {
  const user = applicantOf(req);
  const mine = user ? readApplications().items.find((a) => a.discordId === user.id) : null;
  res.json({ user, configured: discordConfigured, application: mine ? mine.status : null });
});

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

app.get('/api/settings', (req, res) => {
  res.json(readJSON(SETTINGS_FILE, DEFAULT_SETTINGS));
});

app.get('/api/cars', (req, res) => {
  const cars = readJSON(CARS_FILE, []);
  res.json(cars);
});

app.get('/api/streams', (req, res) => {
  const streams = readJSON(STREAMS_FILE, []);
  res.json(Array.isArray(streams) ? streams : []);
});

app.get('/api/stats', (req, res) => {
  const cars = readJSON(CARS_FILE, []);
  const available = cars.filter((c) => !c.sold && Number(c.stock) !== 0);
  res.json({
    total: cars.length,
    available: available.length,
    sold: cars.filter((c) => c.sold).length,
    categories: new Set(cars.map((c) => c.category)).size
  });
});

/* ------------------------------------------------------------------ */
/* Jobs API (public)                                                   */
/* ------------------------------------------------------------------ */

app.get('/api/applications/status', (req, res) => {
  res.json({ open: readApplications().open });
});

const lastApplyByUser = new Map();

const PLAYTIME_LABELS = {
  lt2: 'أقل من ساعتين',
  '2-4': '2 - 4 ساعات',
  '4-6': '4 - 6 ساعات',
  gt6: 'أكثر من 6 ساعات'
};
const EXPERIENCE_LABELS = {
  yes: 'نعم، لديه خبرة سابقة',
  no: 'لا، أول تجربة'
};
const SHIFT_LABELS = {
  morning: 'صباحية',
  evening: 'مسائية',
  flexible: 'حسب الحاجة'
};
const PLAYTIME_VALUES = Object.keys(PLAYTIME_LABELS);
const EXPERIENCE_VALUES = Object.keys(EXPERIENCE_LABELS);
const SHIFT_VALUES = Object.keys(SHIFT_LABELS);

function labelOf(map, value) {
  return map[value] || value || '';
}

async function botRequest(endpoint, body, label, method = 'POST') {
  const botToken = (process.env.DISCORD_BOT_TOKEN || '').trim();
  if (!botToken) throw new Error('missing_bot_token');
  const res = await fetch(`${roles.apiBase}${endpoint}`, {
    method,
    headers: { Authorization: `Bot ${botToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${label} ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}

async function createDiscordInvite() {
  const channelId = (process.env.DISCORD_INVITE_CHANNEL_ID || '').trim();
  if (!channelId) throw new Error('missing_invite_channel');
  const invite = await botRequest(
    `/channels/${encodeURIComponent(channelId)}/invites`,
    { max_age: 86400, max_uses: 1, unique: true, temporary: false },
    'invite_create_failed'
  );
  if (!invite || !invite.code) throw new Error('invite_missing_code');
  return `https://discord.gg/${invite.code}`;
}

async function sendDiscordDm(userId, content) {
  const channel = await botRequest('/users/@me/channels', { recipient_id: userId }, 'dm_channel_failed');
  await botRequest(
    `/channels/${encodeURIComponent(channel.id)}/messages`,
    { content: String(content).slice(0, 1900) },
    'dm_send_failed'
  );
}

async function announceAcceptance(item) {
  const channelId = (process.env.DISCORD_ACCEPTED_CHANNEL_ID || '').trim();
  if (!channelId) throw new Error('missing_accepted_channel');
  const by = item.acceptedBy || {};
  await botRequest(
    `/channels/${encodeURIComponent(channelId)}/messages`,
    {
      content: `🎉 مبروك <@${item.discordId}>، تم قبولك!`,
      embeds: [
        {
          title: '✅ تم قبول متقدم جديد',
          color: 0x57c98d,
          fields: [
            { name: 'المقبول', value: `<@${item.discordId}>`, inline: true },
            { name: 'اسم الشخصية', value: String(item.name || '—').slice(0, 100), inline: true },
            { name: 'تم القبول من قبل', value: by.id ? `<@${by.id}>` : '—', inline: true }
          ],
          footer: { text: 'NEXT CHAPTER MOTORS — OUT LAW' },
          timestamp: item.acceptedAt
        }
      ],
      // Ping only the accepted applicant.
      allowed_mentions: { parse: [], users: [item.discordId] }
    },
    'announce_failed'
  );
}

function reviewMessagePayload(item, busyText) {
  const roleId = (process.env.DISCORD_APPLICATIONS_ROLE_ID || '').trim();
  const field = (name, value, inline = false) => ({
    name: String(name).slice(0, 250),
    value: String(value || '—').slice(0, 1000),
    inline
  });

  const fields = [
    field('الاسم', item.name, true),
    field('ديسكورد', item.discordId ? `<@${item.discordId}> (@${item.discord})` : item.discord, true),
    field('العمر', item.age, true),
    field('ساعات التواجد', labelOf(PLAYTIME_LABELS, item.playtime), true),
    field('خبرة سابقة', labelOf(EXPERIENCE_LABELS, item.experience), true),
    field('فترة الدوام', labelOf(SHIFT_LABELS, item.availability), true)
  ];

  if (item.discordId) fields.push(field('آيدي ديسكورد', item.discordId, true));
  if (item.contact) fields.push(field('التواصل', item.contact, true));
  fields.push(
    field('ليش يبي ينضم', item.why),
    field('المهارات', item.skills),
    field('موقف العميل', item.scenario)
  );
  if (item.about) fields.push(field('نبذة', item.about));

  const status = item.status || 'pending';
  let color = 0x38bdf8;
  let title = 'طلب تقديم جديد | NEXT CHAPTER MOTORS';
  let content = `${roleId ? `<@&${roleId}> ` : ''}📥 طلب تقديم جديد من <@${item.discordId}>`;
  const mentions = { parse: [], users: item.discordId ? [item.discordId] : [], roles: roleId ? [roleId] : [] };

  if (status === 'accepted') {
    color = 0x57c98d;
    title = '✅ تم قبول الطلب | NEXT CHAPTER MOTORS';
    const by = item.acceptedBy || {};
    content = `✅ تم قبول طلب <@${item.discordId}>`;
    const dmLine = item.dmStatus === 'sent'
      ? 'رسالة الخاص: وصلت ✅'
      : item.dmStatus === 'failed'
      ? `رسالة الخاص: ما وصلت ❌ (${item.dmError || ''})`
      : 'رسالة الخاص: لم ترسل بعد';
    const annLine = item.announceStatus === 'sent'
      ? 'إعلان القبول: نزل ✅'
      : item.announceStatus === 'failed'
      ? `إعلان القبول: فشل ❌ (${item.announceError || ''})`
      : 'إعلان القبول: لم يرسل بعد';
    fields.push(field('القرار', `${by.id ? `<@${by.id}>` : by.name || 'الإدارة'}\n${dmLine}\n${annLine}`));
  } else if (status === 'rejected') {
    color = 0xe34856;
    title = '❌ تم رفض الطلب | NEXT CHAPTER MOTORS';
    const by = item.rejectedBy || {};
    content = `❌ تم رفض طلب <@${item.discordId}>`;
    const dmLine = item.rejectDmStatus === 'sent'
      ? 'رسالة الرفض بالخاص: وصلت ✅'
      : item.rejectDmStatus === 'failed'
      ? `رسالة الرفض بالخاص: ما وصلت ❌ (${item.rejectDmError || ''})`
      : 'رسالة الرفض بالخاص: لم ترسل';
    fields.push(field('القرار', `${by.id ? `<@${by.id}>` : by.name || 'الإدارة'}\n${dmLine}`));
  }

  if (busyText) fields.push(field('جاري التنفيذ', busyText));

  return {
    content: busyText ? `⏳ جاري مراجعة طلب <@${item.discordId}>` : content,
    embeds: [
      {
        title,
        color,
        fields,
        footer: { text: 'NEXT CHAPTER MOTORS — OUT LAW' },
        timestamp: item.createdAt
      }
    ],
    components: reviewButtons(item.id, item, Boolean(busyText)),
    // Only ping roles on the first send, never when editing the card.
    allowed_mentions: status === 'pending' && !busyText ? mentions : { parse: [] }
  };
}

async function patchReviewMessage(channelId, messageId, item) {
  if (!channelId || !messageId) return;
  await botRequest(
    `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    reviewMessagePayload(item),
    'review_update_failed',
    'PATCH'
  );
}

async function syncReviewMessage(item) {
  if (!item || !item.reviewMessage) return;
  try {
    await patchReviewMessage(item.reviewMessage.channelId, item.reviewMessage.messageId, item);
  } catch (err) {
    console.error('[review-message] update failed:', err.message);
  }
}

async function notifyDiscordApplication(record) {
  const url = (process.env.DISCORD_APPLICATIONS_WEBHOOK || '').trim();
  const channelId = (process.env.DISCORD_APPLICATIONS_CHANNEL_ID || '').trim();
  if (!url && !channelId) return;

  // Send through the bot first: buttons only deliver interactions on bot/app messages.
  if (channelId && (process.env.DISCORD_BOT_TOKEN || '').trim()) {
    try {
      const msg = await botRequest(
        `/channels/${encodeURIComponent(channelId)}/messages`,
        reviewMessagePayload(record),
        'application_notify_failed'
      );
      await updateApplication(record.id, { reviewMessage: { channelId, messageId: msg.id } });
      return;
    } catch (err) {
      console.error('[applications-notify] bot send failed, trying webhook fallback:', err.message);
    }
  }

  if (!url) return;
  try {
    const payload = reviewMessagePayload(record);
    // Webhooks without an application owner cannot receive button interactions.
    delete payload.components;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) {
      console.error('[discord-webhook] failed:', res.status, (await res.text().catch(() => '')).slice(0, 200));
    }
  } catch (err) {
    console.error('[discord-webhook] error:', err.message);
  }
}

app.post('/api/applications', asyncRoute(async (req, res) => {
  const user = applicantOf(req);
  if (!user) return res.status(401).json({ error: 'not_logged_in' });

  const data = readApplications();
  if (!data.open) return res.status(403).json({ error: 'closed' });
  if (data.items.some((a) => a.discordId === user.id)) {
    return res.status(409).json({ error: 'already_applied' });
  }

  const last = lastApplyByUser.get(user.id) || 0;
  if (Date.now() - last < 20000) return res.status(429).json({ error: 'too_fast' });

  const name = cleanText(req.body.name, 80);
  const playtime = String(req.body.playtime || '').trim();
  const experience = String(req.body.experience || '').trim();
  const availability = String(req.body.availability || '').trim();
  const why = cleanText(req.body.why, 1200);
  const skills = cleanText(req.body.skills, 1200);
  const scenario = cleanText(req.body.scenario, 1200);
  const ageRaw = Number(req.body.age);

  if (
    name.length < 2 ||
    why.length < 20 ||
    skills.length < 15 ||
    scenario.length < 15 ||
    !PLAYTIME_VALUES.includes(playtime) ||
    !EXPERIENCE_VALUES.includes(experience) ||
    !SHIFT_VALUES.includes(availability) ||
    !Number.isFinite(ageRaw) ||
    ageRaw < 13 ||
    ageRaw > 100
  ) {
    return res.status(400).json({ error: 'required' });
  }

  // Discord identity comes from the login only, never from the form.
  const record = {
    id: crypto.randomUUID(),
    name,
    discord: user.username,
    discordId: user.id,
    age: Math.floor(ageRaw),
    playtime,
    experience,
    availability,
    why,
    skills,
    scenario,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  data.items.unshift(record);
  if (data.items.length > 500) data.items.length = 500;

  lastApplyByUser.set(user.id, Date.now());
  await writeJSON(APPLICATIONS_FILE, data);
  res.status(201).json({ ok: true });

  // Notify the Discord channel in the background; a webhook failure must
  // never fail the application itself.
  notifyDiscordApplication(record);
}));

/* ------------------------------------------------------------------ */
/* Admin API                                                           */
/* ------------------------------------------------------------------ */

function sanitizeCar(input) {
  const car = {
    name: String(input.name || '').trim().slice(0, 60),
    category: String(input.category || 'b').trim().slice(0, 20),
    price: Number(input.price) || 0,
    speed: Number(input.speed) || 0,
    accel: Number(input.accel) || 0,
    seats: Number(input.seats) || 2,
    image: String(input.image || '').trim().slice(0, 500),
    featured: Boolean(input.featured),
    sold: Boolean(input.sold),
    stock: Number.isFinite(Number(input.stock)) ? Number(input.stock) : 1,
    descAr: String(input.descAr || '').trim().slice(0, 600),
    descEn: String(input.descEn || '').trim().slice(0, 600)
  };
  return car;
}

app.post('/api/cars', requireAdmin, async (req, res) => {
  const car = sanitizeCar(req.body);
  if (!car.name) return res.status(400).json({ error: 'name_required' });
  const cars = readJSON(CARS_FILE, []);
  const record = { id: crypto.randomUUID(), ...car, createdAt: new Date().toISOString() };
  cars.unshift(record);
  await writeJSON(CARS_FILE, cars);
  res.status(201).json(record);
});

app.put('/api/cars/:id', requireAdmin, async (req, res) => {
  const cars = readJSON(CARS_FILE, []);
  const index = cars.findIndex((c) => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'not_found' });
  const car = sanitizeCar(req.body);
  if (!car.name) return res.status(400).json({ error: 'name_required' });
  cars[index] = { ...cars[index], ...car, updatedAt: new Date().toISOString() };
  await writeJSON(CARS_FILE, cars);
  res.json(cars[index]);
});

app.delete('/api/cars/:id', requireAdmin, async (req, res) => {
  const cars = readJSON(CARS_FILE, []);
  const next = cars.filter((c) => c.id !== req.params.id);
  if (next.length === cars.length) return res.status(404).json({ error: 'not_found' });
  await writeJSON(CARS_FILE, next);
  res.json({ ok: true });
});

/* Streams ------------------------------------------------------------ */

const STREAM_PLATFORMS = ['twitch', 'youtube', 'kick', 'tiktok', 'other'];

function sanitizeStream(input) {
  const platform = String(input.platform || 'other').trim().toLowerCase();
  return {
    title: String(input.title || '').trim().slice(0, 100),
    platform: STREAM_PLATFORMS.includes(platform) ? platform : 'other',
    channel: String(input.channel || '').trim().slice(0, 60),
    url: String(input.url || '').trim().slice(0, 500),
    live: Boolean(input.live)
  };
}

app.post('/api/streams', requireAdmin, async (req, res) => {
  const stream = sanitizeStream(req.body);
  if (!stream.title) return res.status(400).json({ error: 'title_required' });
  if (!/^https?:\/\/.+/i.test(stream.url)) return res.status(400).json({ error: 'url_required' });
  const streams = readJSON(STREAMS_FILE, []);
  const list = Array.isArray(streams) ? streams : [];
  const record = { id: crypto.randomUUID(), ...stream, createdAt: new Date().toISOString() };
  list.unshift(record);
  await writeJSON(STREAMS_FILE, list);
  res.status(201).json(record);
});

app.put('/api/streams/:id', requireAdmin, async (req, res) => {
  const streams = readJSON(STREAMS_FILE, []);
  const list = Array.isArray(streams) ? streams : [];
  const index = list.findIndex((s) => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'not_found' });
  const stream = sanitizeStream(req.body);
  if (!stream.title) return res.status(400).json({ error: 'title_required' });
  if (!/^https?:\/\/.+/i.test(stream.url)) return res.status(400).json({ error: 'url_required' });
  list[index] = { ...list[index], ...stream, updatedAt: new Date().toISOString() };
  await writeJSON(STREAMS_FILE, list);
  res.json(list[index]);
});

app.delete('/api/streams/:id', requireAdmin, async (req, res) => {
  const streams = readJSON(STREAMS_FILE, []);
  const list = Array.isArray(streams) ? streams : [];
  const next = list.filter((s) => s.id !== req.params.id);
  if (next.length === list.length) return res.status(404).json({ error: 'not_found' });
  await writeJSON(STREAMS_FILE, next);
  res.json({ ok: true });
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  const current = readJSON(SETTINGS_FILE, DEFAULT_SETTINGS);
  const allowed = Object.keys(DEFAULT_SETTINGS);
  const next = { ...current };
  for (const key of allowed) {
    if (typeof req.body[key] === 'string') {
      next[key] = req.body[key].slice(0, 1000);
    }
  }
  await writeJSON(SETTINGS_FILE, next);
  res.json(next);
});

/* ------------------------------------------------------------------ */
/* Jobs API (admin)                                                    */
/* ------------------------------------------------------------------ */

app.get('/api/applications', requireAdmin, (req, res) => {
  res.json(readApplications());
});

app.put('/api/applications/status', requireAdmin, async (req, res) => {
  const data = readApplications();
  data.open = Boolean(req.body.open);
  await writeJSON(APPLICATIONS_FILE, data);
  res.json({ open: data.open });

  ensurePanel().catch((err) => console.error('[panel]', err.message));
});

app.post('/api/applications/panel', requireAdmin, asyncRoute(async (req, res) => {
  const channelId = (process.env.DISCORD_PANEL_CHANNEL_ID || '').trim();
  if (!channelId || !(process.env.DISCORD_PUBLIC_KEY || '').trim()) {
    return res.status(400).json({ error: 'panel_config', message: 'اضبط DISCORD_PANEL_CHANNEL_ID و DISCORD_PUBLIC_KEY أول' });
  }
  try {
    const message = await botRequest(
      `/channels/${encodeURIComponent(channelId)}/messages`,
      panelMessage(readApplications().open),
      'panel_send_failed'
    );
    const data = readApplications();
    data.panel = { channelId, messageId: message.id };
    await writeJSON(APPLICATIONS_FILE, data);
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ error: 'panel_failed', message: discordErrorMessage(err) });
  }
}));

app.delete('/api/applications/:id', requireAdmin, async (req, res) => {
  const data = readApplications();
  const target = data.items.find((item) => item.id === req.params.id);
  const next = data.items.filter((item) => item.id !== req.params.id);
  if (next.length === data.items.length) return res.status(404).json({ error: 'not_found' });
  data.items = next;
  await writeJSON(APPLICATIONS_FILE, data);
  res.json({ ok: true });

  if (target && target.reviewMessage) {
    botRequest(
      `/channels/${encodeURIComponent(target.reviewMessage.channelId)}/messages/${encodeURIComponent(target.reviewMessage.messageId)}`,
      { content: '🗑️ حُذف هذا الطلب من لوحة الإدارة.', embeds: [], components: [], allowed_mentions: { parse: [] } },
      'review_clear_failed',
      'PATCH'
    ).catch((err) => console.error('[review-message] clear failed:', err.message));
  }
});

const accepting = new Set();

function discordErrorMessage(err) {
  const text = String(err.message);
  if (/50007/.test(text)) return 'خاص العضو مقفل';
  if (/missing_bot_token/.test(text)) return 'DISCORD_BOT_TOKEN غير مضبوط';
  if (/missing_invite_channel/.test(text)) return 'DISCORD_INVITE_CHANNEL_ID غير مضبوط';
  if (/missing_accepted_channel/.test(text)) return 'DISCORD_ACCEPTED_CHANNEL_ID غير مضبوط';
  if (/50001|50013/.test(text)) return 'البوت ما عنده صلاحية على الروم';
  return text.slice(0, 200);
}

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function processAccept(id, admin) {
  if (accepting.has(id)) throw httpError(409, 'الطلب قيد المعالجة');
  accepting.add(id);

  try {
    let item = readApplications().items.find((a) => a.id === id);
    if (!item) throw httpError(404, 'الطلب غير موجود');
    if (!item.discordId) {
      throw httpError(400, 'الطلب قديم وما فيه حساب ديسكورد، احذفه وخل المتقدم يقدم من جديد.');
    }

    // Record the decision first; Discord delivery can be retried afterwards.
    if (item.status !== 'accepted') {
      item = await updateApplication(id, {
        status: 'accepted',
        acceptedAt: new Date().toISOString(),
        acceptedBy: { id: admin.id, name: admin.name || admin.username },
        rejectedAt: null,
        rejectedBy: null,
        rejectDmStatus: null
      });
    }

    if (item.announceStatus !== 'sent') {
      try {
        await announceAcceptance(item);
        item = await updateApplication(id, { announceStatus: 'sent', announceError: '' });
      } catch (err) {
        console.error('[accept] announce failed:', err.message);
        item = await updateApplication(id, { announceStatus: 'failed', announceError: discordErrorMessage(err) });
      }
    }

    if (item && item.dmStatus !== 'sent') {
      try {
        // The invite is optional: without an invite channel only the message is sent.
        let inviteUrl = '';
        if ((process.env.DISCORD_INVITE_CHANNEL_ID || '').trim()) {
          inviteUrl = await createDiscordInvite();
          item = await updateApplication(id, { inviteCode: inviteUrl.split('/').pop() });
        }
        await sendDiscordDm(
          item.discordId,
          `🎉 مبروك <@${item.discordId}>!\nتم قبولك في **NEXT CHAPTER MOTORS** (الشخصية: ${item.name}).` +
            (inviteUrl ? `\nرابط دخولك (مرة واحدة ولمدة 24 ساعة):\n${inviteUrl}` : '')
        );
        item = await updateApplication(id, { dmStatus: 'sent', dmError: '', dmSentAt: new Date().toISOString() });
      } catch (err) {
        console.error('[accept] dm failed:', err.message);
        item = await updateApplication(id, { dmStatus: 'failed', dmError: discordErrorMessage(err) });
      }
    }

    if (!item) throw httpError(404, 'الطلب غير موجود');
    await syncReviewMessage(item);
    return item;
  } finally {
    accepting.delete(id);
  }
}

async function processReject(id, admin) {
  if (accepting.has(id)) throw httpError(409, 'الطلب قيد المعالجة');
  accepting.add(id);

  try {
    let item = readApplications().items.find((a) => a.id === id);
    if (!item) throw httpError(404, 'الطلب غير موجود');
    if (item.status === 'accepted') {
      throw httpError(409, 'هذا الطلب مقبول بالفعل وما ينرفض بعد القبول.');
    }

    item = await updateApplication(id, {
      status: 'rejected',
      rejectedAt: new Date().toISOString(),
      rejectedBy: { id: admin.id, name: admin.name || admin.username }
    });

    if (item.discordId && item.rejectDmStatus !== 'sent') {
      try {
        await sendDiscordDm(
          item.discordId,
          `شكراً لتقديمك في **NEXT CHAPTER MOTORS** (الشخصية: ${item.name}).\n` +
            'نعتذر، تم رفض طلبك هذه المرة. نتمنى لك التوفيق وتقدر تجرب معنا مستقبلاً.'
        );
        item = await updateApplication(id, { rejectDmStatus: 'sent', rejectDmError: '' });
      } catch (err) {
        console.error('[reject] dm failed:', err.message);
        item = await updateApplication(id, { rejectDmStatus: 'failed', rejectDmError: discordErrorMessage(err) });
      }
    }

    await syncReviewMessage(item);
    return item;
  } finally {
    accepting.delete(id);
  }
}

app.post('/api/applications/:id/accept', requireAdmin, asyncRoute(async (req, res) => {
  try {
    const item = await processAccept(req.params.id, req.session.user);
    res.json({ ok: true, item });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: 'accept_failed', message: err.message || 'accept_failed' });
  }
}));

app.post('/api/applications/:id/reject', requireAdmin, asyncRoute(async (req, res) => {
  try {
    const item = await processReject(req.params.id, req.session.user);
    res.json({ ok: true, item });
  } catch (err) {
    res.status(err.statusCode || 500).json({ error: 'reject_failed', message: err.message || 'reject_failed' });
  }
}));

/* Uploads ----------------------------------------------------------- */

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // Never trust the client's extension (an "image" named x.html would run as a page).
    const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }[file.mimetype];
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype);
    cb(ok ? null : new Error('only images allowed'), ok);
  }
});

app.post('/api/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'no_file' });
    if (store.enabled) {
      try {
        await store.saveUpload(req.file.filename);
      } catch (syncErr) {
        console.error('[github-sync] upload save failed:', syncErr.message);
      }
    }
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

app.get('/admin', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
});

app.get('/careers', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'careers.html'));
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'server_error' });
});

// Keep the open/close panel posted in DISCORD_PANEL_CHANNEL_ID automatically.
async function ensurePanel() {
  const channelId = (process.env.DISCORD_PANEL_CHANNEL_ID || '').trim();
  if (!channelId || !(process.env.DISCORD_BOT_TOKEN || '').trim()) return;

  const current = readApplications();
  if (current.panel && current.panel.channelId === channelId && current.panel.messageId) {
    try {
      await botRequest(
        `/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(current.panel.messageId)}`,
        panelMessage(current.open),
        'panel_update_failed',
        'PATCH'
      );
      return;
    } catch (err) {
      console.warn('[panel] existing panel update failed, posting a new one:', err.message);
    }
  }

  const message = await botRequest(
    `/channels/${encodeURIComponent(channelId)}/messages`,
    panelMessage(readApplications().open),
    'panel_send_failed'
  );
  const data = readApplications();
  data.panel = { channelId, messageId: message.id };
  await writeJSON(APPLICATIONS_FILE, data);
  console.log('[panel] open/close panel is live in channel', channelId);
}

async function start() {
  bootstrap();

  // Restore admin edits/uploads from GitHub. The port opens right away so health
  // checks pass, while /api and /auth wait for this to finish.
  if (store.enabled) {
    dataReady = store.pull().catch((err) => console.error('[github-sync] restore failed:', err.message)).then(() => { dataLoaded = true; });
  }
  dataReady.then(() => ensurePanel()).catch((err) => console.error('[panel] auto-send failed:', err.message));

  app.listen(PORT, () => {
    console.log('');
    console.log('  NEXT CHAPTER MOTORS');
    console.log(`  الموقع:  http://localhost:${PORT}`);
    console.log(`  الإدارة: http://localhost:${PORT}/admin`);
    if (!discordConfigured) {
      console.log('  ⚠  ديسكورد غير مُفعّل: أضف DISCORD_CLIENT_ID و DISCORD_CLIENT_SECRET في ملف .env');
    }
    console.log(
      store.enabled
        ? '  ✓ حفظ البيانات على GitHub مُفعّل'
        : '  ℹ  حفظ البيانات على GitHub غير مُفعّل (اختياري)'
    );
    if (roles.enabled) {
      console.log('  ✓ صلاحيات الإدارة عبر رتبة ديسكورد');
    } else if (roles.configured) {
      console.log('  ⚠ لازم تحدد DISCORD_GUILD_ID و DISCORD_ADMIN_ROLE_ID مع بعض لتفعيل الرتبة');
    }
    console.log('');
  });
}

start();
