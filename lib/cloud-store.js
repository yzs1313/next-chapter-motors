/**
 * Optional GitHub-backed persistence.
 *
 * When GITHUB_TOKEN + GITHUB_REPO are set, the app keeps `data/*.json` and
 * uploaded images in a dedicated `data` branch of the GitHub repo. Render (and
 * other free hosts) use an ephemeral disk, so this is what makes admin edits
 * and uploads survive restarts/redeploys.
 *
 * The data branch is separate from the deploy branch on purpose: commits to it
 * do NOT trigger new deploys on Render.
 *
 * Disabled automatically when token/repo are missing.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const API = (process.env.GITHUB_API_BASE || 'https://api.github.com').replace(/\/$/, '');
const TOKEN = (process.env.GITHUB_TOKEN || '').trim();
const REPO = (process.env.GITHUB_REPO || '').trim();
const DATA_BRANCH = (process.env.GITHUB_DATA_BRANCH || 'data').trim();
const SOURCE_BRANCH = (process.env.GITHUB_SOURCE_BRANCH || 'main').trim();

const enabled = Boolean(TOKEN && /^[^/]+\/[^/]+$/.test(REPO));

const DATA_FILES = [
  'data/cars.json',
  'data/settings.json',
  'data/admins.json',
  'data/applications.json',
  'data/streams.json'
];
const MANIFEST = 'data/uploads.json';

function log(...args) {
  console.log('[github-sync]', ...args);
}

function warn(...args) {
  console.warn('[github-sync]', ...args);
}

async function api(method, endpoint, body) {
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'next-chapter-motors',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    // Never let a slow/hung GitHub response block the app.
    signal: AbortSignal.timeout(15000)
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${method} ${endpoint} -> ${res.status} ${text.slice(0, 200)}`);
  }
  if (res.status === 204) return {};
  return res.json();
}

function contentsPath(rel) {
  return `/repos/${REPO}/contents/${rel
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

/* ------------------------------------------------------------------ */
/* Branch helpers                                                      */
/* ------------------------------------------------------------------ */

let branchReady = null;

async function ensureDataBranch() {
  if (!enabled) return false;
  if (branchReady) return branchReady;

  branchReady = (async () => {
    try {
      const branch = await api('GET', `/repos/${REPO}/branches/${encodeURIComponent(DATA_BRANCH)}`);
      if (branch) return true;

      // Create the data branch from the source branch head.
      const ref = await api('GET', `/repos/${REPO}/git/ref/heads/${encodeURIComponent(SOURCE_BRANCH)}`);
      if (!ref || !ref.object) {
        warn(`source branch "${SOURCE_BRANCH}" not found`);
        return false;
      }
      await api('POST', `/repos/${REPO}/git/refs`, {
        ref: `refs/heads/${DATA_BRANCH}`,
        sha: ref.object.sha
      });
      log(`created branch "${DATA_BRANCH}"`);
      return true;
    } catch (err) {
      // 422 = branch already created by a concurrent call.
      if (String(err.message).includes('422')) return true;
      warn('ensureDataBranch failed:', err.message);
      return false;
    }
  })();

  return branchReady;
}

/* ------------------------------------------------------------------ */
/* Read / write                                                        */
/* ------------------------------------------------------------------ */

async function getFile(rel) {
  const data = await api(
    'GET',
    `${contentsPath(rel)}?ref=${encodeURIComponent(DATA_BRANCH)}`
  );
  if (!data || data.type !== 'file' || !data.content) return null;
  return { sha: data.sha, buffer: Buffer.from(data.content, 'base64') };
}

let chain = Promise.resolve();

function queue(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

async function putFile(rel, buffer, message) {
  return queue(async () => {
    const current = await getFile(rel);
    await api('PUT', contentsPath(rel), {
      message,
      branch: DATA_BRANCH,
      content: buffer.toString('base64'),
      ...(current ? { sha: current.sha } : {})
    });
  });
}

/**
 * Restore data files and uploaded images from the data branch.
 * Remote wins, because it is the newest state written by the admin panel.
 */
async function pull() {
  if (!enabled) return;
  log(`restoring from ${REPO}@${DATA_BRANCH}`);

  const ok = await ensureDataBranch();
  if (!ok) return;

  for (const rel of DATA_FILES) {
    try {
      const file = await getFile(rel);
      if (file) {
        fs.writeFileSync(path.join(ROOT, rel), file.buffer);
        log(`restored ${rel}`);
      }
    } catch (err) {
      warn(`restore ${rel} failed:`, err.message);
    }
  }

  try {
    const manifest = await getFile(MANIFEST);
    if (!manifest) return;
    manifestCache = JSON.parse(manifest.buffer.toString('utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(manifestCache)) manifestCache = [];

    let restored = 0;
    for (const name of manifestCache) {
      const rel = `public/uploads/${name}`;
      const dest = path.join(ROOT, rel);
      if (fs.existsSync(dest)) continue;
      const file = await getFile(rel);
      if (file) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, file.buffer);
        restored++;
      }
    }
    if (restored) log(`restored ${restored} uploaded image(s)`);
  } catch (err) {
    warn('restore uploads failed:', err.message);
  }
}

async function saveJSON(rel, value) {
  if (!enabled) return;
  if (!(await ensureDataBranch())) return;
  await putFile(rel, Buffer.from(JSON.stringify(value, null, 2), 'utf8'), `update ${rel}`);
}

let manifestCache = null;

async function getManifest() {
  if (manifestCache) return manifestCache;
  const file = await getFile(MANIFEST);
  if (file) {
    try {
      const parsed = JSON.parse(file.buffer.toString('utf8').replace(/^\uFEFF/, ''));
      manifestCache = Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      manifestCache = [];
    }
  } else {
    manifestCache = [];
  }
  return manifestCache;
}

async function saveUpload(filename) {
  if (!enabled) return;
  if (!(await ensureDataBranch())) return;

  const rel = `public/uploads/${filename}`;
  const buffer = fs.readFileSync(path.join(ROOT, rel));
  await putFile(rel, buffer, `upload ${filename}`);

  const manifest = await getManifest();
  if (!manifest.includes(filename)) {
    manifest.push(filename);
    await putFile(MANIFEST, Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'), 'update uploads manifest');
  }
}

module.exports = { enabled, pull, saveJSON, saveUpload };
