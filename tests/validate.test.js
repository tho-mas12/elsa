import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, sanitizeCsvCell, validateAbsences, validateFaculty, validateTimetable } from '../src/validate.js';
import { SAMPLE_CONFIG, SAMPLE_FACULTY, SAMPLE_TIMETABLE } from '../src/data/sample.js';

test('sample timetable passes validateTimetable', () => {
  const res = validateTimetable(SAMPLE_TIMETABLE, SAMPLE_FACULTY, SAMPLE_CONFIG);
  assert.equal(res.ok, true, res.errors.map((e) => e.message).join('; '));
});

test('parseCsv handles BOM, quotes, and rejects oversized input', () => {
  const csv = '\uFEFFid,name,dept,subjects,labQualified\r\nF01,"Dr. A, Xavier",IT,DBMS;SQL,true';
  const parsed = parseCsv(csv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.rows[0].name, 'Dr. A, Xavier');

  const big = 'a,b\n' + '1,2\n'.repeat(5005);
  assert.equal(parseCsv(big).ok, false);
});

test('validateTimetable rejects unknown faculty and clashing rows with row numbers', () => {
  const rows = [
    { __row: 2, day: 'Mon', period: '1', facultyId: 'NOPE', classId: 'C1', subject: 'X', type: 'theory' },
    { __row: 3, day: 'Mon', period: '1', facultyId: 'F01', classId: 'C1', subject: 'Y', type: 'theory' }
  ];
  const res = validateTimetable(rows, SAMPLE_FACULTY, SAMPLE_CONFIG);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.row === 2 && e.field === 'facultyId'));
  assert.ok(res.errors.some((e) => e.row === 3 && e.field === 'classId'));
});

test('validateFaculty rejects missing columns and invalid labQualified', () => {
  const res = validateFaculty([{ __row: 2, id: 'F99', name: 'Test', dept: 'IT', subjects: 'AI', labQualified: 'maybe' }]);
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].row, 2);
});

test('validateAbsences rejects Sunday and reports zero-slot info', () => {
  const sun = validateAbsences([{ facultyId: 'F01', periods: 'all' }], SAMPLE_FACULTY, SAMPLE_CONFIG, '2026-12-06');
  assert.equal(sun.ok, false);
  assert.match(sun.errors[0].message, /Sunday/);

  const zero = validateAbsences([{ facultyId: 'F01', periods: [7] }], SAMPLE_FACULTY, SAMPLE_CONFIG, '2026-12-09', SAMPLE_TIMETABLE);
  assert.equal(zero.ok, true);
  assert.ok(zero.infos[0].includes('0 scheduled classes'));
});

test('sanitizeCsvCell neutralizes formula injection', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
});
