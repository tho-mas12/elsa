import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaSql = readFileSync(join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');

const SEED = {
  hods: [
    ['HOD-CS', 'Dr. M. Arockiam', 'Computer Science', 'hod_cs', '123', true, true],
    ['HOD-IT', 'Dr. A. Xavier', 'Information Technology', 'hod_it', '123', true, true]
  ],
  staff: [
    ['S-IRM', 'IRM', 'Prof. I. R. Maria', 'Computer Science', 'Assoc. Prof', '+91 98421 10001', ['OR', 'WAD Lab'], true, 'irm', '123', true],
    ['S-SR', 'SR', 'Prof. S. Ramesh', 'Computer Science', 'Asst. Prof', '+91 98421 10002', ['CN', 'Hardware Lab', 'WAD Lab'], true, 'sr', '123', true],
    ['S-JR', 'JR', 'Dr. J. Roselin', 'Computer Science', 'Asst. Prof', '+91 98421 10003', ['OS', 'CN'], true, 'jr', '123', true],
    ['S-SE', 'SE', 'Prof. S. Elango', 'Computer Science', 'Asst. Prof', '+91 98421 10004', ['GE', 'OS'], false, 'se', '123', true],
    ['S-MMA', 'MMA', 'Dr. M. Mohamed Ali', 'Computer Science', 'Assoc. Prof', '+91 98421 10005', ['WAD', 'WAD Lab'], true, 'mma', '123', true],
    ['S-VS', 'VS', 'Ms. V. Sandhya', 'Computer Science', 'Asst. Prof', '+91 98421 10006', ['Soft Skills', 'Hardware Lab'], true, 'vs', '123', true],
    ['S-SSP', 'SSP', 'Mr. S. Sathish Prabhu', 'Computer Science', 'Asst. Prof', '+91 98421 10007', ['Soft Skills', 'OR'], true, 'ssp', '123', true],
    ['S-KS', 'KS', 'Dr. K. Selvam', 'Computer Science', 'Prof', '+91 98421 10008', ['Hardware Lab', 'CN'], true, 'ks', '123', true],
    ['S-AB', 'AB', 'Ms. A. Banu', 'Computer Science', 'Asst. Prof', '+91 98421 10009', ['Hardware Lab', 'GE'], true, 'ab', '123', true]
  ],
  reps: [
    ['REP-CSB', 'Arun Kumar (Rep)', "III B.Sc. CS 'B'", '+91 90031 55001', 'rep_csb', '123', 'S-SR', true]
  ],
  deptConfigs: [
    ['Computer Science', 5, 3, 'TEA BREAK', ['1.45-2.40pm', '2.40-3.35pm', '3.35-4.30pm', '4.30-5.40pm', '5.40-6.30pm'], ['A', 'B', 'C', 'D', 'E', 'F']],
    ['Information Technology', 5, 3, 'BREAK', ['09:00-09:55', '09:55-10:50', '10:50-11:45', '12:05-01:00', '01:00-01:55'], ['A', 'B', 'C', 'D', 'E', 'F']]
  ],
  classes: [
    ["I B.Sc. CS 'A'", 'Computer Science', 'I Year', 'A'],
    ["II B.Sc. CS 'A'", 'Computer Science', 'II Year', 'A'],
    ["III B.Sc. CS 'A'", 'Computer Science', 'III Year', 'A'],
    ["III B.Sc. CS 'B'", 'Computer Science', 'III Year', 'B']
  ],
  timetable: [
    ["III B.Sc. CS 'B'", 'A', 1, 'OR', 'S-IRM', 'theory'], ["III B.Sc. CS 'B'", 'A', 2, 'CN', 'S-SR', 'theory'],
    ["III B.Sc. CS 'B'", 'A', 3, 'OS', 'S-JR', 'theory'], ["III B.Sc. CS 'B'", 'A', 4, 'GE', 'S-SE', 'theory'],
    ["III B.Sc. CS 'B'", 'A', 5, 'OS', 'S-JR', 'theory'], ["III B.Sc. CS 'B'", 'B', 1, 'OR', 'S-IRM', 'theory'],
    ["III B.Sc. CS 'B'", 'B', 2, 'CN', 'S-SR', 'theory'], ["III B.Sc. CS 'B'", 'B', 3, 'Soft Skills', 'S-VS', 'theory'],
    ["III B.Sc. CS 'B'", 'B', 4, 'Soft Skills', 'S-SSP', 'theory'], ["III B.Sc. CS 'B'", 'B', 5, 'WAD', 'S-MMA', 'theory'],
    ["III B.Sc. CS 'B'", 'C', 1, 'Hardware Lab', 'S-KS', 'lab'], ["III B.Sc. CS 'B'", 'C', 2, 'Hardware Lab', 'S-KS', 'lab'],
    ["III B.Sc. CS 'B'", 'C', 3, 'Hardware Lab', 'S-KS', 'lab'], ["III B.Sc. CS 'B'", 'C', 4, 'WAD', 'S-MMA', 'theory'],
    ["III B.Sc. CS 'B'", 'C', 5, 'GE', 'S-SE', 'theory'], ["III B.Sc. CS 'B'", 'D', 1, 'OR', 'S-IRM', 'theory'],
    ["III B.Sc. CS 'B'", 'D', 2, 'CN', 'S-SR', 'theory'], ["III B.Sc. CS 'B'", 'D', 3, 'WAD', 'S-MMA', 'theory'],
    ["III B.Sc. CS 'B'", 'D', 4, 'OS', 'S-JR', 'theory'], ["III B.Sc. CS 'B'", 'D', 5, 'CN', 'S-SR', 'theory'],
    ["III B.Sc. CS 'B'", 'E', 1, 'WAD Lab', 'S-MMA', 'lab'], ["III B.Sc. CS 'B'", 'E', 2, 'WAD Lab', 'S-MMA', 'lab'],
    ["III B.Sc. CS 'B'", 'E', 3, 'WAD Lab', 'S-MMA', 'lab'], ["III B.Sc. CS 'B'", 'E', 4, 'GE', 'S-SE', 'theory'],
    ["III B.Sc. CS 'B'", 'E', 5, 'OS', 'S-JR', 'theory'], ["III B.Sc. CS 'B'", 'F', 1, 'GE', 'S-SE', 'theory'],
    ["III B.Sc. CS 'B'", 'F', 2, 'OR', 'S-IRM', 'theory'], ["III B.Sc. CS 'B'", 'F', 3, 'OS', 'S-JR', 'theory'],
    ["III B.Sc. CS 'B'", 'F', 4, 'WAD', 'S-MMA', 'theory'], ["III B.Sc. CS 'B'", 'F', 5, 'CN', 'S-SR', 'theory'],
    ["III B.Sc. CS 'A'", 'A', 1, 'CN', 'S-JR', 'theory'], ["III B.Sc. CS 'A'", 'A', 2, 'OR', 'S-SSP', 'theory'],
    ["III B.Sc. CS 'A'", 'A', 3, 'WAD', 'S-MMA', 'theory'], ["III B.Sc. CS 'A'", 'A', 4, 'OR', 'S-IRM', 'theory'],
    ["III B.Sc. CS 'A'", 'A', 5, 'GE', 'S-AB', 'theory'], ["II B.Sc. CS 'A'", 'A', 1, 'Soft Skills', 'S-VS', 'theory'],
    ["II B.Sc. CS 'A'", 'A', 2, 'GE', 'S-AB', 'theory'], ["I B.Sc. CS 'A'", 'A', 1, 'Hardware Lab', 'S-KS', 'lab'],
    ["I B.Sc. CS 'A'", 'A', 3, 'CN', 'S-SR', 'theory']
  ],
  absences: [
    ['ABS-1', '2026-12-08', 'A', 'S-SR', 'leave', 'Medical Leave', 'all'],
    ['ABS-2', '2026-12-08', 'A', 'S-SE', 'meeting', 'IQAC Board Meeting (H4 only)', [4]]
  ],
  substitutions: [
    ['SUB-1', '2026-12-08', 'A', "III B.Sc. CS 'B'", 2, 'CN', 'S-SR', 'leave', 'S-JR', null, 'Priority 1: Same subject (CN) & free in Order A Hour 2', 'same-subject'],
    ['SUB-2', '2026-12-08', 'A', "III B.Sc. CS 'B'", 4, 'GE', 'S-SE', 'meeting', 'S-AB', null, 'Priority 1: Same subject (GE) & free in Order A Hour 4', 'same-subject']
  ]
};

export async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(schemaSql);

    for (const r of SEED.hods) {
      await client.query(
        'INSERT INTO hod_accounts (id, name, dept, user_id, password, enabled, can_edit_timetable) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING',
        r
      );
    }
    for (const r of SEED.staff) {
      await client.query(
        'INSERT INTO staff_profiles (id, code, name, dept, designation, mobile, subjects, lab_qualified, user_id, password, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING',
        [r[0], r[1], r[2], r[3], r[4], r[5], JSON.stringify(r[6]), r[7], r[8], r[9], r[10]]
      );
    }
    for (const r of SEED.reps) {
      await client.query(
        'INSERT INTO student_reps (id, name, class_id, mobile, user_id, password, created_by_staff_id, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING',
        r
      );
    }
    for (const r of SEED.deptConfigs) {
      await client.query(
        'INSERT INTO dept_schedule_configs (dept, total_hours, break_after_hour, break_label, hour_timings, day_orders) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb) ON CONFLICT (dept) DO NOTHING',
        [r[0], r[1], r[2], r[3], JSON.stringify(r[4]), JSON.stringify(r[5])]
      );
    }
    for (const r of SEED.classes) {
      await client.query(
        'INSERT INTO class_sections (id, dept, year, section) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING',
        r
      );
    }
    for (const r of SEED.timetable) {
      await client.query(
        'INSERT INTO timetable_slots (class_id, day_order, hour, subject, staff_id, type) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (class_id, day_order, hour) DO NOTHING',
        r
      );
    }
    for (const r of SEED.absences) {
      await client.query(
        'INSERT INTO daily_absences (id, date, day_order, staff_id, reason, note, hours) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT (id) DO NOTHING',
        [r[0], r[1], r[2], r[3], r[4], r[5], JSON.stringify(r[6])]
      );
    }
    for (const r of SEED.substitutions) {
      await client.query(
        'INSERT INTO daily_substitutions (id, date, day_order, class_id, hour, subject, absent_staff_id, reason, substitute_staff_id, combine_with_class_id, explanation, priority_tier) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING',
        r
      );
    }
    await client.query('COMMIT');
    console.log('Supabase schema and initial seed verified successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initDatabase()
    .then(() => pool.end())
    .catch((err) => { console.error(err); process.exit(1); });
}
