/**
 * Pure decision engine for ClassCover. No DOM, no localStorage, zero dependencies.
 * @typedef {{ id: string, name: string, dept: string, designation?: string, subjects: string[], labQualified: boolean }} Faculty
 * @typedef {{ day: string, period: number, facultyId: string, classId: string, subject: string, type: 'theory'|'lab' }} TimetableEntry
 * @typedef {{ facultyId: string, periods: 'all' | number[] }} Absence
 * @typedef {{ date: string, day: string, period: number, classId: string, subject: string, absentId: string, substituteId: string }} LedgerEntry
 * @typedef {{ key: string, day: string, period: number, classId: string, subject: string, type: 'theory'|'lab', absentId: string }} Slot
 * @typedef {{ slotKey: string, slot: Slot, substituteId: string, score: number, reasons: string[], pinned: boolean, overCap?: boolean }} Assignment
 * @typedef {{ slot: Slot, reason: string, suggestion: string }} Unresolved
 */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

/** @param {string} isoDate */
export function weekdayOf(isoDate) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== isoDate) return null;
  return WEEKDAYS[d.getUTCDay()];
}

const slotKeyOf = (day, period, classId) => `${day}|${period}|${classId}`;
const countBy = (arr, fn) => arr.reduce((m, x) => { const k = fn(x); m.set(k, (m.get(k) || 0) + 1); return m; }, new Map());

/** @param {TimetableEntry[]} timetable @param {Absence[]} absences @param {string} date */
export function getAffectedSlots(timetable, absences, date) {
  const day = weekdayOf(date);
  if (!day) return [];
  const absMap = new Map(absences.map((a) => [a.facultyId, a.periods]));
  return timetable
    .filter((e) => {
      if (e.day !== day || !absMap.has(e.facultyId)) return false;
      const p = absMap.get(e.facultyId);
      return p === 'all' || (Array.isArray(p) && p.includes(e.period));
    })
    .map((e) => ({
      key: slotKeyOf(e.day, e.period, e.classId),
      day: e.day,
      period: e.period,
      classId: e.classId,
      subject: e.subject,
      type: e.type,
      absentId: e.facultyId
    }))
    .sort((a, b) => a.period - b.period || a.classId.localeCompare(b.classId));
}

/** Check H1-H5 for one candidate against a slot and context. */
function checkHardRules(cand, slot, ctx) {
  const { timetable, absences, ledger, config, date, planSoFar } = ctx;
  if (absences.some((a) => a.facultyId === cand.id)) return 'Absent on this date';
  if (timetable.some((e) => e.day === slot.day && e.period === slot.period && e.facultyId === cand.id)) {
    return `Busy in P${slot.period}`;
  }
  const bookedInPlan = planSoFar.some((a) => a.slot.period === slot.period && a.substituteId === cand.id);
  const bookedInLedger = ledger.some((l) => l.date === date && l.period === slot.period && l.substituteId === cand.id);
  if (bookedInPlan || bookedInLedger) return `Already covering P${slot.period}`;
  const subsToday = planSoFar.filter((a) => a.substituteId === cand.id).length +
    ledger.filter((l) => l.date === date && l.substituteId === cand.id).length;
  if (subsToday >= config.dailyCap) return 'At daily cap';
  if (slot.type === 'lab' && config.labRequiresQualified && !cand.labQualified) return 'Not lab-qualified';
  return null;
}

/** @param {Slot} slot @param {object} ctx */
export function getCandidates(slot, ctx) {
  const eligible = [];
  const rejected = [];
  for (const fac of ctx.faculty) {
    const reason = checkHardRules(fac, slot, ctx);
    if (reason) rejected.push({ facultyId: fac.id, reason });
    else eligible.push({ faculty: fac });
  }
  return { eligible, rejected };
}

/** @param {Faculty} candidate @param {Slot} slot @param {object} ctx */
export function scoreCandidate(candidate, slot, ctx) {
  const { faculty, timetable, ledger, config, date, planSoFar, eligibleCount } = ctx;
  const w = config.weights;
  const monthKey = date.slice(0, 7);
  const monthCount = ledger.filter((l) => l.substituteId === candidate.id && l.date.startsWith(monthKey)).length;
  const totalCount = ledger.filter((l) => l.substituteId === candidate.id).length;
  const absentFac = faculty.find((f) => f.id === slot.absentId);
  const sameDept = absentFac && candidate.dept === absentFac.dept;
  const teachesSubj = candidate.subjects.some((s) => s.toLowerCase() === slot.subject.toLowerCase());
  const teachingToday = timetable.filter((e) => e.day === slot.day && e.facultyId === candidate.id).length;
  const subsToday = planSoFar.filter((a) => a.substituteId === candidate.id).length +
    ledger.filter((l) => l.date === date && l.substituteId === candidate.id).length;
  const loadRatio = (teachingToday + subsToday) / (config.periodsPerDay || 7);

  const score = Number((
    w.fairness * monthCount +
    w.dept * (sameDept ? 0 : 1) +
    w.subject * (teachesSubj ? 0 : 1) +
    w.load * loadRatio
  ).toFixed(4));

  const reasons = [
    `Free in P${slot.period}`,
    sameDept ? `Same dept (${candidate.dept})` : `Cross-dept (${candidate.dept})`,
    teachesSubj ? `Teaches ${slot.subject}` : `Load ${teachingToday + subsToday}/${config.periodsPerDay}`,
    `${monthCount} sub${monthCount === 1 ? '' : 's'} this month${eligibleCount ? ` (of ${eligibleCount} eligible)` : ''}`
  ];
  return { score, reasons, totalCount };
}

function dominantUnresolved(rejected, slot, dailyCap) {
  const counts = countBy(rejected, (r) => r.reason);
  if (slot.type === 'lab' && counts.get('Not lab-qualified') > 0 && (counts.get('Busy in P' + slot.period) || 0) < rejected.length) {
    return { reason: 'No lab-qualified staff free', suggestion: 'Reschedule the lab or assign a theory revision' };
  }
  if ((counts.get('At daily cap') || 0) > 0) {
    return { reason: `All free staff are at the daily cap (${dailyCap})`, suggestion: 'HOD may approve an over-cap assignment' };
  }
  return { reason: `No staff free in P${slot.period}`, suggestion: 'Merge with a parallel section or assign self-study' };
}

/** @param {LedgerEntry[]} ledger @param {string[]} facultyIds @param {string} monthKey */
export function fairnessSpread(ledger, facultyIds, monthKey) {
  if (!facultyIds.length) return 0;
  const counts = facultyIds.map((id) => ledger.filter((l) => l.substituteId === id && l.date.startsWith(monthKey)).length);
  return Math.max(...counts) - Math.min(...counts);
}

export function buildPlan({ faculty, timetable, absences, ledger, config, date, pinned = {} }) {
  const t0 = nowMs();
  const monthKey = date.slice(0, 7);
  const facultyIds = faculty.map((f) => f.id);
  const fairnessSpreadBefore = fairnessSpread(ledger, facultyIds, monthKey);
  const slots = getAffectedSlots(timetable, absences, date);
  const assignments = [];
  const unresolved = [];
  const remaining = [];
  let droppedPins = 0;

  for (const slot of slots) {
    const pinnedId = pinned[slot.key];
    if (pinnedId) {
      const cand = faculty.find((f) => f.id === pinnedId);
      const ctx = { faculty, timetable, absences, ledger, config, date, planSoFar: assignments };
      if (cand && !checkHardRules(cand, slot, ctx)) {
        const sc = scoreCandidate(cand, slot, { ...ctx, eligibleCount: 1 });
        assignments.push({ slotKey: slot.key, slot, substituteId: cand.id, score: sc.score, reasons: ['Pinned by HOD', ...sc.reasons], pinned: true });
        continue;
      }
      droppedPins += 1;
    }
    remaining.push(slot);
  }

  while (remaining.length > 0) {
    const ctx = { faculty, timetable, absences, ledger, config, date, planSoFar: assignments };
    let bestIdx = 0;
    let bestCandInfo = null;
    for (let i = 0; i < remaining.length; i++) {
      const info = getCandidates(remaining[i], ctx);
      if (!bestCandInfo || info.eligible.length < bestCandInfo.eligible.length) {
        bestIdx = i;
        bestCandInfo = info;
      }
    }
    const [slot] = remaining.splice(bestIdx, 1);
    if (bestCandInfo.eligible.length === 0) {
      const { reason, suggestion } = dominantUnresolved(bestCandInfo.rejected, slot, config.dailyCap);
      unresolved.push({ slot, reason, suggestion });
      continue;
    }
    const scored = bestCandInfo.eligible.map(({ faculty: cand }) => {
      const s = scoreCandidate(cand, slot, { ...ctx, eligibleCount: bestCandInfo.eligible.length });
      return { cand, ...s };
    }).sort((a, b) => a.score - b.score || a.totalCount - b.totalCount || a.cand.name.localeCompare(b.cand.name));
    const pick = scored[0];
    assignments.push({ slotKey: slot.key, slot, substituteId: pick.cand.id, score: pick.score, reasons: pick.reasons, pinned: false });
  }

  assignments.sort((a, b) => a.slot.period - b.slot.period || a.slot.classId.localeCompare(b.slot.classId));
  unresolved.sort((a, b) => a.slot.period - b.slot.period || a.slot.classId.localeCompare(b.slot.classId));
  const projectedLedger = [...ledger, ...assignments.map((a) => ({ date, day: a.slot.day, period: a.slot.period, classId: a.slot.classId, subject: a.slot.subject, absentId: a.slot.absentId, substituteId: a.substituteId }))];

  return {
    assignments,
    unresolved,
    stats: {
      slotsTotal: slots.length,
      assigned: assignments.length,
      unresolved: unresolved.length,
      distinctSubstitutes: new Set(assignments.map((a) => a.substituteId)).size,
      engineMs: Number((nowMs() - t0).toFixed(2)),
      fairnessSpreadBefore,
      fairnessSpreadAfter: fairnessSpread(projectedLedger, facultyIds, monthKey),
      droppedPins
    }
  };
}

/** Independent verifier for H1-H5, double-bookings, and slot coverage. Does not reuse getCandidates. */
export function verifyPlan(plan, input) {
  const { faculty, timetable, absences, ledger, config, date } = input;
  const violations = [];
  const absentSet = new Set(absences.map((a) => a.facultyId));
  const facMap = new Map(faculty.map((f) => [f.id, f]));
  const expectedSlots = getAffectedSlots(timetable, absences, date);
  const seenPeriodSub = new Set();
  const subDayCount = new Map();

  for (const a of plan.assignments) {
    const sub = facMap.get(a.substituteId);
    if (!sub) { violations.push(`Unknown substitute ${a.substituteId}`); continue; }
    if (absentSet.has(sub.id)) violations.push(`H1 violated: ${sub.name} is absent on ${date}`);
    if (timetable.some((e) => e.day === a.slot.day && e.period === a.slot.period && e.facultyId === sub.id)) {
      violations.push(`H2 violated: ${sub.name} is teaching in P${a.slot.period}`);
    }
    const pk = `${a.slot.period}|${sub.id}`;
    if (seenPeriodSub.has(pk) || ledger.some((l) => l.date === date && l.period === a.slot.period && l.substituteId === sub.id)) {
      violations.push(`H3 violated: ${sub.name} double-booked in P${a.slot.period}`);
    }
    seenPeriodSub.add(pk);
    const prev = subDayCount.get(sub.id) || ledger.filter((l) => l.date === date && l.substituteId === sub.id).length;
    subDayCount.set(sub.id, prev + 1);
    if (!a.overCap && prev + 1 > config.dailyCap) violations.push(`H4 violated: ${sub.name} exceeds daily cap (${config.dailyCap})`);
    if (a.slot.type === 'lab' && config.labRequiresQualified && !sub.labQualified) {
      violations.push(`H5 violated: ${sub.name} is not lab-qualified for ${a.slot.subject}`);
    }
  }

  const covered = new Set([...plan.assignments.map((a) => a.slotKey), ...plan.unresolved.map((u) => u.slot.key)]);
  for (const s of expectedSlots) {
    if (!covered.has(s.key)) violations.push(`Missing affected slot ${s.key}`);
  }
  return { ok: violations.length === 0, violations };
}

export function applyOverride(plan, slotKey, facultyId, input, { approveOverCap = false } = {}) {
  const { faculty, timetable, absences, ledger, config, date } = input;
  const cand = faculty.find((f) => f.id === facultyId);
  if (!cand) return { error: 'Selected faculty not found.' };

  const existingA = plan.assignments.find((a) => a.slotKey === slotKey);
  const existingU = plan.unresolved.find((u) => u.slot.key === slotKey);
  const slot = existingA ? existingA.slot : existingU ? existingU.slot : null;
  if (!slot) return { error: 'Slot not found in current plan.' };

  const otherAssignments = plan.assignments.filter((a) => a.slotKey !== slotKey);
  if (absences.some((a) => a.facultyId === cand.id)) return { error: `${cand.name} is absent on ${date}.` };
  if (timetable.some((e) => e.day === slot.day && e.period === slot.period && e.facultyId === cand.id)) {
    return { error: `${cand.name} already has a class in P${slot.period}.` };
  }
  if (otherAssignments.some((a) => a.slot.period === slot.period && a.substituteId === cand.id) ||
      ledger.some((l) => l.date === date && l.period === slot.period && l.substituteId === cand.id)) {
    return { error: `${cand.name} is already assigned to another class in P${slot.period}.` };
  }
  if (slot.type === 'lab' && config.labRequiresQualified && !cand.labQualified) {
    return { error: `${cand.name} is not lab-qualified for ${slot.subject}.` };
  }

  const subsToday = otherAssignments.filter((a) => a.substituteId === cand.id).length +
    ledger.filter((l) => l.date === date && l.substituteId === cand.id).length;
  const overCap = subsToday >= config.dailyCap;
  if (overCap && !approveOverCap) {
    return { error: `${cand.name} is at the daily cap (${config.dailyCap}). Tick "Approve over-cap" to override.` };
  }

  const sc = scoreCandidate(cand, slot, { faculty, timetable, absences, ledger, config, date, planSoFar: otherAssignments });
  const nextAssignments = [...otherAssignments, {
    slotKey, slot, substituteId: cand.id, score: sc.score,
    reasons: [overCap ? 'Overridden by HOD (over-cap approved)' : 'Overridden by HOD', ...sc.reasons],
    pinned: true, overCap
  }].sort((a, b) => a.slot.period - b.slot.period || a.slot.classId.localeCompare(b.slot.classId));

  const nextUnresolved = plan.unresolved.filter((u) => u.slot.key !== slotKey);
  const warnings = overCap ? [`Over-cap override approved for ${cand.name}.`] : [];
  return {
    plan: {
      assignments: nextAssignments,
      unresolved: nextUnresolved,
      stats: { ...plan.stats, assigned: nextAssignments.length, unresolved: nextUnresolved.length, distinctSubstitutes: new Set(nextAssignments.map((a) => a.substituteId)).size }
    },
    warnings
  };
}

export function commitPlan(ledger, plan, date) {
  const newEntries = plan.assignments.map((a) => ({
    date, day: a.slot.day, period: a.slot.period, classId: a.slot.classId,
    subject: a.slot.subject, absentId: a.slot.absentId, substituteId: a.substituteId
  }));
  return [...ledger, ...newEntries];
}

export function undoLastCommit(ledger) {
  if (!ledger.length) return [];
  const lastDate = ledger[ledger.length - 1].date;
  let cut = ledger.length;
  while (cut > 0 && ledger[cut - 1].date === lastDate) cut -= 1;
  return ledger.slice(0, cut);
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulateMonth({ faculty, timetable, config, days = 20, seed = 42, absencesPerDay = 2, strategy = 'classcover' }) {
  const rng = mulberry32(seed);
  let ledger = [];
  const workDays = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07',
    '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14',
    '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21',
    '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28'];

  for (let d = 0; d < Math.min(days, workDays.length); d++) {
    const date = workDays[d];
    const pool = [...faculty];
    const absences = [];
    for (let k = 0; k < Math.min(absencesPerDay, pool.length); k++) {
      const idx = Math.floor(rng() * pool.length);
      absences.push({ facultyId: pool.splice(idx, 1)[0].id, periods: 'all' });
    }
    if (strategy === 'classcover') {
      const plan = buildPlan({ faculty, timetable, absences, ledger, config, date });
      ledger = commitPlan(ledger, plan, date);
    } else {
      const slots = getAffectedSlots(timetable, absences, date);
      const planSoFar = [];
      const sortedFac = [...faculty].sort((a, b) => a.name.localeCompare(b.name));
      for (const slot of slots) {
        const ctx = { faculty: sortedFac, timetable, absences, ledger, config, date, planSoFar };
        const { eligible } = getCandidates(slot, ctx);
        if (eligible.length) planSoFar.push({ slotKey: slot.key, slot, substituteId: eligible[0].faculty.id });
      }
      ledger = commitPlan(ledger, { assignments: planSoFar }, date);
    }
  }
  const counts = Object.fromEntries(faculty.map((f) => [f.id, ledger.filter((l) => l.substituteId === f.id).length]));
  return { counts, spread: fairnessSpread(ledger, faculty.map((f) => f.id), '2026-12') };
}

export function formatNoticeText(plan, meta) {
  const { date, deptLabel, facultyMap, timings = [] } = meta;
  const lines = [`*Arrangement - ${weekdayOf(date) || ''}, ${date}* (${deptLabel || 'All Depts'})`];
  for (const a of plan.assignments) {
    const absName = facultyMap.get(a.slot.absentId)?.name || a.slot.absentId;
    const subName = facultyMap.get(a.substituteId)?.name || a.substituteId;
    const time = timings[a.slot.period - 1] ? ` (${timings[a.slot.period - 1]})` : '';
    lines.push(`P${a.slot.period}${time} | ${a.slot.classId} | ${a.slot.subject} | ${absName} -> ${subName}`);
  }
  for (const u of plan.unresolved) {
    lines.push(`Unassigned: P${u.slot.period} | ${u.slot.classId} | ${u.reason}`);
  }
  lines.push('_Issued by HOD via ClassCover_');
  return lines.join('\n');
}
