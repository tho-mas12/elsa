/**
 * Versioned localStorage persistence and client-side role/audit helpers.
 * Safe against unavailable storage or corrupt JSON.
 */
import { SAMPLE_CLASSES, SAMPLE_CONFIG, SAMPLE_FACULTY, SAMPLE_LEDGER, SAMPLE_TIMETABLE } from './data/sample.js';

export const STORAGE_KEYS = {
  ledger: 'classcover:v1:ledger',
  config: 'classcover:v1:config',
  data: 'classcover:v1:data'
};

const ROLE_PINS = {
  admin: '1234',
  hod: '2026',
  staff: '1111'
};

const clone = (v) => JSON.parse(JSON.stringify(v));

function defaultData() {
  return {
    faculty: clone(SAMPLE_FACULTY),
    timetable: clone(SAMPLE_TIMETABLE),
    classes: clone(SAMPLE_CLASSES),
    leaveRequests: [],
    auditLog: [
      { ts: '2026-12-08 09:00', role: 'Admin', action: 'INIT', detail: 'Loaded college demo dataset (12 faculty, 6 classes)' }
    ]
  };
}

function resolveStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage || null; } catch { return null; }
}

function safeRead(store, key, fallback) {
  if (!store) return { value: clone(fallback), recovered: true };
  try {
    const raw = store.getItem(key);
    if (raw === null || raw === undefined) return { value: clone(fallback), recovered: false };
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object') throw new Error('Invalid shape');
    return { value: parsed, recovered: false };
  } catch {
    return { value: clone(fallback), recovered: true };
  }
}

function safeWrite(store, key, value) {
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Load all state from storage, falling back to defaults with a notice if corrupt/unavailable. */
export function loadState(storage) {
  const store = resolveStorage(storage);
  const led = safeRead(store, STORAGE_KEYS.ledger, SAMPLE_LEDGER);
  const cfg = safeRead(store, STORAGE_KEYS.config, SAMPLE_CONFIG);
  const dat = safeRead(store, STORAGE_KEYS.data, defaultData());

  const ledger = Array.isArray(led.value) ? led.value : clone(SAMPLE_LEDGER);
  const config = cfg.value && cfg.value.weights ? cfg.value : clone(SAMPLE_CONFIG);
  const data = dat.value && Array.isArray(dat.value.faculty) && Array.isArray(dat.value.timetable)
    ? { ...defaultData(), ...dat.value }
    : defaultData();

  const notice = !store
    ? 'Local storage is unavailable; running in memory with demo data.'
    : (led.recovered || cfg.recovered || dat.recovered)
      ? 'Corrupt saved data detected; restored safe defaults.'
      : null;

  return { ledger, config, data, notice };
}

export function saveLedger(ledger, storage) { return safeWrite(resolveStorage(storage), STORAGE_KEYS.ledger, ledger); }
export function saveConfig(config, storage) { return safeWrite(resolveStorage(storage), STORAGE_KEYS.config, config); }
export function saveData(data, storage) { return safeWrite(resolveStorage(storage), STORAGE_KEYS.data, data); }

export function resetDemoData(storage) {
  const store = resolveStorage(storage);
  const state = { ledger: clone(SAMPLE_LEDGER), config: clone(SAMPLE_CONFIG), data: defaultData(), notice: null };
  saveLedger(state.ledger, store);
  saveConfig(state.config, store);
  saveData(state.data, store);
  return state;
}

export function verifyRolePin(role, pin) {
  return ROLE_PINS[role] === String(pin || '').trim();
}

export function appendAudit(auditLog, role, action, detail) {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const next = [{ ts, role, action, detail }, ...(auditLog || [])];
  return next.slice(0, 40);
}
