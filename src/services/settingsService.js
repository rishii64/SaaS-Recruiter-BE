const config = require('../config');
const { SystemSetting } = require('../models');

let cachedMap = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 30 * 1000;

const invalidateSettingsCache = () => {
  cachedMap = null;
  cacheExpiresAt = 0;
};

const getSettingsMap = async () => {
  if (cachedMap && Date.now() < cacheExpiresAt) {
    return cachedMap;
  }
  try {
    const rows = await SystemSetting.findAll({ raw: true });
    const map = {};
    rows.forEach((r) => {
      map[r.key] = r.value;
    });
    cachedMap = map;
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    return map;
  } catch {
    return cachedMap || {};
  }
};

const getSetting = async (key, fallback = null) => {
  const map = await getSettingsMap();
  const val = map[key];
  return val !== undefined && val !== null && String(val).trim() !== '' ? val : fallback;
};

const getPlatformName = async () => {
  return getSetting('platform_name', config.appName);
};

const getInvitationExpiryHours = async () => {
  const raw = await getSetting('invitation_expiry_hours', String(config.invitationExpiryHours));
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : config.invitationExpiryHours;
};

const extractEmailAddress = (fromStr) => {
  const match = String(fromStr || '').match(/<([^>]+)>/);
  if (match) return match[1];
  if (fromStr && fromStr.includes('@')) return fromStr.trim();
  return config.smtp.user || 'noreply@talentpulse.local';
};

const getSmtpFromAddress = async () => {
  const defaultName = 'TalentPulse HR';
  const name = await getSetting('smtp_from_name', defaultName);
  const email = extractEmailAddress(config.smtp.from);
  return `"${String(name).replace(/"/g, '')}" <${email}>`;
};

const isCandidateSelfUpdateAllowed = async () => {
  const raw = await getSetting('allow_candidate_self_update', 'true');
  return String(raw).toLowerCase() !== 'false';
};

const getPublicSettings = async () => {
  const [platform_name, invitation_expiry_hours, allow_candidate_self_update] = await Promise.all([
    getPlatformName(),
    getInvitationExpiryHours(),
    isCandidateSelfUpdateAllowed(),
  ]);
  return {
    platform_name,
    invitation_expiry_hours,
    allow_candidate_self_update,
  };
};

module.exports = {
  invalidateSettingsCache,
  getSettingsMap,
  getSetting,
  getPlatformName,
  getInvitationExpiryHours,
  getSmtpFromAddress,
  isCandidateSelfUpdateAllowed,
  getPublicSettings,
};
