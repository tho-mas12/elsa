-- ELSA (Emergency Leave Staff Allocation) — Supabase PostgreSQL Schema

CREATE TABLE IF NOT EXISTS hod_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  dept TEXT NOT NULL,
  user_id TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  can_edit_timetable BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff_profiles (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  dept TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT 'Asst. Prof',
  mobile TEXT NOT NULL DEFAULT 'N/A',
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  lab_qualified BOOLEAN NOT NULL DEFAULT FALSE,
  user_id TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_reps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  mobile TEXT NOT NULL DEFAULT 'N/A',
  user_id TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_by_staff_id TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dept_schedule_configs (
  dept TEXT PRIMARY KEY,
  total_hours INTEGER NOT NULL DEFAULT 5,
  break_after_hour INTEGER NOT NULL DEFAULT 3,
  break_label TEXT NOT NULL DEFAULT 'TEA BREAK',
  hour_timings JSONB NOT NULL DEFAULT '[]'::jsonb,
  day_orders JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS class_sections (
  id TEXT PRIMARY KEY,
  dept TEXT NOT NULL,
  year TEXT NOT NULL,
  section TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS timetable_slots (
  class_id TEXT NOT NULL,
  day_order TEXT NOT NULL,
  hour INTEGER NOT NULL,
  subject TEXT NOT NULL,
  staff_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('theory', 'lab')),
  PRIMARY KEY (class_id, day_order, hour)
);

CREATE TABLE IF NOT EXISTS daily_absences (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  day_order TEXT NOT NULL,
  staff_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('leave', 'meeting')),
  note TEXT NOT NULL DEFAULT '',
  hours JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_substitutions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  day_order TEXT NOT NULL,
  class_id TEXT NOT NULL,
  hour INTEGER NOT NULL,
  subject TEXT NOT NULL,
  absent_staff_id TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('leave', 'meeting')),
  substitute_staff_id TEXT,
  combine_with_class_id TEXT,
  explanation TEXT NOT NULL,
  priority_tier TEXT NOT NULL
);
