/**
 * Pure presentation helpers for ELSA UI. Safe to import in Node 20+ tests.
 */

const PALETTE_TONES = ['tone-ocean', 'tone-teal', 'tone-navy', 'tone-amber', 'tone-emerald'];

/** @param {string} name */
export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const clean = parts.filter((p) => !/^(dr|prof|mr|ms|mrs)\.?$/i.test(p));
  const use = clean.length >= 2 ? clean : parts;
  return (use[0][0] + use[use.length - 1][0]).toUpperCase();
}

/** @param {string} name */
export function avatarTone(name) {
  let hash = 0;
  const s = String(name || '');
  for (let i = 0; i < s.length; i++) hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  return PALETTE_TONES[Math.abs(hash) % PALETTE_TONES.length];
}

/** @param {number} n */
export function formatCount(n) {
  if (!Number.isFinite(n)) return '0';
  return Math.round(n).toLocaleString('en-US');
}

/** @param {number} t */
export function easeOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}
