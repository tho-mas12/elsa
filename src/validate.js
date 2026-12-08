/**
 * Pure CSV & domain validation for ClassCover. No DOM, no localStorage.
 */
import { weekdayOf } from './engine.js';

const MAX_BYTES = 1024 * 1024;
const MAX_ROWS = 5000;

/** @param {string} text */
export function parseCsv(text) {
  if (typeof text !== 'string') return { ok: false, errors: [{ row: 0, field: 'file', message: 'Invalid CSV input.' }], rows: [] };
  if (text.length > MAX_BYTES) return { ok: false, errors: [{ row: 0, field: 'file', message: 'CSV exceeds 1 MB limit.' }], rows: [] };

  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim()); cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) lines.push(row);
      row = []; cell = '';
      if (lines.length > MAX_ROWS + 1) return { ok: false, errors: [{ row: lines.length, field: 'file', message: 'CSV exceeds 5000 rows.' }], rows: [] };
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) lines.push(row);
  if (lines.length < 2) return { ok: false, errors: [{ row: 1, field: 'file', message: 'CSV must include header and at least one row.' }], rows: [] };

  const headers = lines[0].map((h) => h.trim());
  const rows = lines.slice(1).map((vals, idx) => {
    const obj = { __row: idx + 2 };
    headers.forEach((h, i) => { obj[h] = vals[i] ?? ''; });
    return obj;
  });
  return { ok: true, errors: [], headers, rows };
}

/** @param {object[]} rows */
export function validateFaculty(rows) {
  const errors = [];
  const data = [];
  const seenIds = new Set();
  const required = ['id', 'name', 'dept', 'subjects', 'labQualified'];

  if (!rows.length) return { ok: false, errors: [{ row: 1, field: 'file', message: 'No faculty rows found.' }], data: [] };
  for (const col of required) {
    if (!(col in rows[0])) errors.push({ row: 1, field: col, message: `Missing required column "${col}".` });
  }
  if (errors.length) return { ok: false, errors, data: [] };

  rows.forEach((r, idx) => {
    const rowNum = r.__row || idx + 2;
    if (!r.id) errors.push({ row: rowNum, field: 'id', message: 'Faculty id is required.' });
    else if (seenIds.has(r.id)) errors.push({ row: rowNum, field: 'id', message: `Duplicate faculty id "${r.id}".` });
    seenIds.add(r.id);

    if (!r.name) errors.push({ row: rowNum, field: 'name', message: 'Faculty name is required.' });
    if (!r.dept) errors.push({ row: rowNum, field: 'dept', message: 'Department is required.' });

    const labStr = String(r.labQualified).toLowerCase();
    if (!['true', 'false', '1', '0', 'yes', 'no'].includes(labStr)) {
      errors.push({ row: rowNum, field: 'labQualified', message: 'labQualified must be true/false.' });
    }
    const subjects = String(r.subjects || '').split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    data.push({
      id: r.id,
      name: r.name,
      dept: r.dept,
      designation: r.designation || 'Faculty',
      subjects,
      labQualified: ['true', '1', 'yes'].includes(labStr)
    });
  });

  return { ok: errors.length === 0, errors, data: errors.length ? [] : data };
}

/** @param {object[]} rows @param {object[]} faculty @param {object} config */
export function validateTimetable(rows, faculty, config) {
  const errors = [];
  const data = [];
  const required = ['day', 'period', 'facultyId', 'classId', 'subject', 'type'];
  if (!rows.length) return { ok: false, errors: [{ row: 1, field: 'file', message: 'No timetable rows found.' }], data: [] };
  for (const col of required) {
    if (!(col in rows[0])) errors.push({ row: 1, field: col, message: `Missing required column "${col}".` });
  }
  if (errors.length) return { ok: false, errors, data: [] };

  const facSet = new Set(faculty.map((f) => f.id));
  const seenFacSlot = new Set();
  const seenClassSlot = new Set();

  rows.forEach((r, idx) => {
    const rowNum = r.__row || idx + 2;
    const period = Number(r.period);
    if (!config.days.includes(r.day)) errors.push({ row: rowNum, field: 'day', message: `Invalid day "${r.day}".` });
    if (!Number.isInteger(period) || period < 1 || period > config.periodsPerDay) {
      errors.push({ row: rowNum, field: 'period', message: `Period must be 1..${config.periodsPerDay}.` });
    }
    if (!facSet.has(r.facultyId)) errors.push({ row: rowNum, field: 'facultyId', message: `Unknown facultyId "${r.facultyId}".` });
    if (!r.classId) errors.push({ row: rowNum, field: 'classId', message: 'classId is required.' });
    if (!r.subject) errors.push({ row: rowNum, field: 'subject', message: 'subject is required.' });
    if (r.type !== 'theory' && r.type !== 'lab') errors.push({ row: rowNum, field: 'type', message: 'type must be theory or lab.' });

    const fk = `${r.day}|${period}|${r.facultyId}`;
    const ck = `${r.day}|${period}|${r.classId}`;
    if (seenFacSlot.has(fk)) errors.push({ row: rowNum, field: 'facultyId', message: `Faculty ${r.facultyId} double-booked at ${r.day} P${period}.` });
    if (seenClassSlot.has(ck)) errors.push({ row: rowNum, field: 'classId', message: `Class ${r.classId} has two entries at ${r.day} P${period}.` });
    seenFacSlot.add(fk);
    seenClassSlot.add(ck);

    data.push({ day: r.day, period, facultyId: r.facultyId, classId: r.classId, subject: r.subject, type: r.type });
  });

  return { ok: errors.length === 0, errors, data: errors.length ? [] : data };
}

/** @param {object[]} absences @param {object[]} faculty @param {object} config @param {string} date @param {object[]} [timetable] */
export function validateAbsences(absences, faculty, config, date, timetable = []) {
  const errors = [];
  const infos = [];
  const wd = weekdayOf(date);
  if (!wd) {
    errors.push({ row: 0, field: 'date', message: 'Invalid ISO date (expected YYYY-MM-DD).' });
    return { ok: false, errors, infos };
  }
  if (!config.days.includes(wd)) {
    errors.push({ row: 0, field: 'date', message: `No classes on ${wd === 'Sun' ? 'Sunday' : wd}.` });
    return { ok: false, errors, infos };
  }

  const facMap = new Map(faculty.map((f) => [f.id, f]));
  absences.forEach((a, idx) => {
    const fac = facMap.get(a.facultyId);
    if (!fac) {
      errors.push({ row: idx + 1, field: 'facultyId', message: `Unknown faculty "${a.facultyId}".` });
      return;
    }
    if (a.periods !== 'all') {
      if (!Array.isArray(a.periods) || a.periods.some((p) => !Number.isInteger(p) || p < 1 || p > config.periodsPerDay)) {
        errors.push({ row: idx + 1, field: 'periods', message: `Invalid periods for ${fac.name}.` });
        return;
      }
    }
    if (timetable.length) {
      const hasSlot = timetable.some((e) => e.day === wd && e.facultyId === a.facultyId && (a.periods === 'all' || a.periods.includes(e.period)));
      if (!hasSlot) infos.push(`${fac.name} has 0 scheduled classes on ${wd}.`);
    }
  });

  return { ok: errors.length === 0, errors, infos };
}

/** Neutralize spreadsheet formula prefixes (=, +, -, @) for safe CSV export. */
export function sanitizeCsvCell(val) {
  const s = String(val ?? '');
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[,"\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
