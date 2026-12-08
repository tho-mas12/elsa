import express from 'express';
import { pool } from './db.js';
import { initDatabase } from './initDb.js';

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'supabase-postgres' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/state', async (_req, res) => {
  try {
    const [hods, staff, reps, deptConfigs, classes, timetable, absences, substitutions] = await Promise.all([
      pool.query('SELECT id, name, dept, user_id AS "userId", password, enabled, can_edit_timetable AS "canEditTimetable" FROM hod_accounts ORDER BY created_at'),
      pool.query('SELECT id, code, name, dept, designation, mobile, subjects, lab_qualified AS "labQualified", user_id AS "userId", password, enabled FROM staff_profiles ORDER BY created_at'),
      pool.query('SELECT id, name, class_id AS "classId", mobile, user_id AS "userId", password, created_by_staff_id AS "createdByStaffId", enabled FROM student_reps ORDER BY created_at'),
      pool.query('SELECT dept, total_hours AS "totalHours", break_after_hour AS "breakAfterHour", break_label AS "breakLabel", hour_timings AS "hourTimings", day_orders AS "dayOrders" FROM dept_schedule_configs'),
      pool.query('SELECT id, dept, year, section FROM class_sections'),
      pool.query('SELECT class_id AS "classId", day_order AS "dayOrder", hour, subject, staff_id AS "staffId", type FROM timetable_slots'),
      pool.query('SELECT id, date, day_order AS "dayOrder", staff_id AS "staffId", reason, note, hours FROM daily_absences'),
      pool.query('SELECT id, date, day_order AS "dayOrder", class_id AS "classId", hour, subject, absent_staff_id AS "absentStaffId", reason, substitute_staff_id AS "substituteStaffId", combine_with_class_id AS "combineWithClassId", explanation, priority_tier AS "priorityTier" FROM daily_substitutions')
    ]);
    res.json({
      hods: hods.rows,
      staff: staff.rows,
      reps: reps.rows,
      deptConfigs: deptConfigs.rows,
      classes: classes.rows,
      timetable: timetable.rows,
      absences: absences.rows,
      substitutions: substitutions.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/hods', async (req, res) => {
  const h = req.body;
  try {
    await pool.query(
      'INSERT INTO hod_accounts (id, name, dept, user_id, password, enabled, can_edit_timetable) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO UPDATE SET enabled=$6, can_edit_timetable=$7',
      [h.id, h.name, h.dept, h.userId, h.password, h.enabled, h.canEditTimetable]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/staff', async (req, res) => {
  const s = req.body;
  try {
    await pool.query(
      'INSERT INTO staff_profiles (id, code, name, dept, designation, mobile, subjects, lab_qualified, user_id, password, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11) ON CONFLICT (id) DO UPDATE SET enabled=$11',
      [s.id, s.code, s.name, s.dept, s.designation || 'Asst. Prof', s.mobile || 'N/A', JSON.stringify(s.subjects || []), Boolean(s.labQualified), s.userId, s.password, s.enabled]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reps', async (req, res) => {
  const r = req.body;
  try {
    await pool.query(
      'INSERT INTO student_reps (id, name, class_id, mobile, user_id, password, created_by_staff_id, enabled) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO UPDATE SET enabled=$8',
      [r.id, r.name, r.classId, r.mobile || 'N/A', r.userId, r.password, r.createdByStaffId, r.enabled]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/dept-config', async (req, res) => {
  const c = req.body;
  try {
    await pool.query(
      'INSERT INTO dept_schedule_configs (dept, total_hours, break_after_hour, break_label, hour_timings, day_orders) VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb) ON CONFLICT (dept) DO UPDATE SET total_hours=$2, break_after_hour=$3, break_label=$4, hour_timings=$5::jsonb, day_orders=$6::jsonb',
      [c.dept, c.totalHours, c.breakAfterHour, c.breakLabel, JSON.stringify(c.hourTimings), JSON.stringify(c.dayOrders)]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/classes', async (req, res) => {
  const c = req.body;
  try {
    await pool.query(
      'INSERT INTO class_sections (id, dept, year, section) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING',
      [c.id, c.dept, c.year, c.section]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/timetable', async (req, res) => {
  const t = req.body;
  try {
    await pool.query(
      'INSERT INTO timetable_slots (class_id, day_order, hour, subject, staff_id, type) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (class_id, day_order, hour) DO UPDATE SET subject=$4, staff_id=$5, type=$6',
      [t.classId, t.dayOrder, t.hour, t.subject, t.staffId, t.type]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/allocations', async (req, res) => {
  const { absence, substitutions } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (absence) {
      await client.query('DELETE FROM daily_absences WHERE date=$1 AND day_order=$2 AND staff_id=$3', [absence.date, absence.dayOrder, absence.staffId]);
      await client.query(
        'INSERT INTO daily_absences (id, date, day_order, staff_id, reason, note, hours) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)',
        [absence.id, absence.date, absence.dayOrder, absence.staffId, absence.reason, absence.note, JSON.stringify(absence.hours)]
      );
      await client.query('DELETE FROM daily_substitutions WHERE date=$1 AND day_order=$2 AND absent_staff_id=$3', [absence.date, absence.dayOrder, absence.staffId]);
    }
    for (const s of substitutions || []) {
      await client.query('DELETE FROM daily_substitutions WHERE date=$1 AND day_order=$2 AND class_id=$3 AND hour=$4', [s.date, s.dayOrder, s.classId, s.hour]);
      await client.query(
        'INSERT INTO daily_substitutions (id, date, day_order, class_id, hour, subject, absent_staff_id, reason, substitute_staff_id, combine_with_class_id, explanation, priority_tier) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
        [s.id, s.date, s.dayOrder, s.classId, s.hour, s.subject, s.absentStaffId, s.reason, s.substituteStaffId, s.combineWithClassId || null, s.explanation, s.priorityTier]
      );
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

const port = Number(process.env.PORT || 4000);
initDatabase()
  .then(() => {
    app.listen(port, () => console.log(`ELSA API connected to Supabase on http://localhost:${port}`));
  })
  .catch((err) => {
    console.error('Database init failed:', err.message);
    process.exit(1);
  });
