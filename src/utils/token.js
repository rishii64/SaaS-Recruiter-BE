const crypto = require('crypto');

const generateSecureToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const buildTokenPreview = (rawToken) => {
  if (!rawToken || rawToken.length < 12) return '****';
  return `${rawToken.slice(0, 6)}...${rawToken.slice(-4)}`;
};

module.exports = {
  generateSecureToken,
  hashToken,
  buildTokenPreview,
};
