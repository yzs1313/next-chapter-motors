/**
 * Discord role-based admin access.
 *
 * Enabled when DISCORD_GUILD_ID + DISCORD_ADMIN_ROLE_ID are both set.
 * The signed-in user's guild member object is read with the
 * `guilds.members.read` OAuth2 scope, and admin access is granted only when
 * their roles include DISCORD_ADMIN_ROLE_ID.
 *
 * The check is cached briefly to avoid hitting Discord on every request.
 */

const API = (process.env.DISCORD_API_BASE || 'https://discord.com/api').replace(/\/$/, '');
const GUILD_ID = (process.env.DISCORD_GUILD_ID || '').trim();
const ROLE_ID = (process.env.DISCORD_ADMIN_ROLE_ID || '').trim();

const enabled = Boolean(GUILD_ID && ROLE_ID);
const configured = Boolean(GUILD_ID || ROLE_ID);
const scope = enabled ? 'identify guilds.members.read' : 'identify';

const CACHE_TTL = 90 * 1000;
const cache = new Map(); // userId -> { admin, expires }

function remember(userId, admin) {
  cache.set(String(userId), { admin, expires: Date.now() + CACHE_TTL });
  return admin;
}

function lastKnown(userId) {
  const hit = cache.get(String(userId));
  return hit ? hit.admin : null;
}

/**
 * @param {string} accessToken Discord OAuth2 access token (from session)
 * @param {string} userId      Discord user id
 * @returns {Promise<boolean>}
 */
async function isMemberWithRole(accessToken, userId) {
  if (!enabled || !accessToken) return false;

  const hit = cache.get(String(userId));
  if (hit && hit.expires > Date.now()) return hit.admin;

  try {
    const res = await fetch(
      `${API}/users/@me/guilds/${encodeURIComponent(GUILD_ID)}/member`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    // Not a member of the guild.
    if (res.status === 404) return remember(userId, false);

    if (res.status === 401 || res.status === 403) {
      // Missing scope or revoked/expired token.
      const err = new Error(`discord_member_${res.status}`);
      err.code = res.status;
      throw err;
    }
    if (!res.ok) {
      const err = new Error(`discord_member_${res.status}`);
      err.code = res.status;
      throw err;
    }

    const member = await res.json();
    const admin = Array.isArray(member.roles) && member.roles.includes(ROLE_ID);
    return remember(userId, admin);
  } catch (err) {
    // Keep working with the last known answer during a Discord hiccup.
    const fallback = lastKnown(userId);
    if (fallback !== null) return fallback;
    throw err;
  }
}

function forget(userId) {
  cache.delete(String(userId));
}

module.exports = {
  enabled,
  configured,
  scope,
  apiBase: API,
  isMemberWithRole,
  lastKnown,
  forget
};
