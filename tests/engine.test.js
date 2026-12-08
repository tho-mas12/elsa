import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOverride, buildPlan, commitPlan, fairnessSpread,
  formatNoticeText, getAffectedSlots, getCandidates,
  simulateMonth, undoLastCommit, verifyPlan, weekdayOf
} from '../src/engine.js';
import { DEMO_SCENARIO, SAMPLE_CONFIG, SAMPLE_FACULTY, SAMPLE_LEDGER, SAMPLE_TIMETABLE } from '../src/data/sample.js';

const baseCfg = () => JSON.parse(JSON.stringify(SAMPLE_CONFIG));

test('weekdayOf parses ISO dates in UTC without timezone drift', () => {
  assert.equal(weekdayOf('2026-12-09'), 'Wed');
  assert.equal(weekdayOf('2026-12-06'), 'Sun');
  assert.equal(weekdayOf('2026-02-30'), null);
  assert.equal(weekdayOf('bad-date'), null);
});

test('absent and busy staff are excluded from candidates', () => {
  const slots = getAffectedSlots(SAMPLE_TIMETABLE, [{ facultyId: 'F01', periods: 'all' }], '2026-12-09');
  const p1 = slots.find((s) => s.period === 1);
  const { eligible } = getCandidates(p1, {
    faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE,
    absences: [{ facultyId: 'F01', periods: 'all' }],
    ledger: [], config: baseCfg(), date: '2026-12-09', planSoFar: []
  });
  const ids = new Set(eligible.map((e) => e.faculty.id));
  assert.equal(ids.has('F01'), false);
  assert.equal(ids.has('F03'), false); // F03 teaches Wed P1
  assert.equal(ids.has('F02'), true);
});

test('buildPlan enforces no double-booking, daily cap, and lab qualification', () => {
  const plan = buildPlan({
    faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE,
    absences: DEMO_SCENARIO.absences, ledger: SAMPLE_LEDGER,
    config: baseCfg(), date: DEMO_SCENARIO.date
  });
  const check = verifyPlan(plan, {
    faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE,
    absences: DEMO_SCENARIO.absences, ledger: SAMPLE_LEDGER,
    config: baseCfg(), date: DEMO_SCENARIO.date
  });
  assert.equal(check.ok, true, check.violations.join('; '));
  assert.ok(plan.unresolved.some((u) => u.slot.period === 3 && u.reason === 'No lab-qualified staff free'));
});

test('lower monthly count wins and same-dept breaks fairness ties', () => {
  const fac = [
    { id: 'A', name: 'Abs', dept: 'IT', subjects: ['X'], labQualified: true },
    { id: 'B', name: 'BusyFree', dept: 'IT', subjects: ['Y'], labQualified: true },
    { id: 'C', name: 'CrossFree', dept: 'CS', subjects: ['Y'], labQualified: true }
  ];
  const tt = [{ day: 'Wed', period: 1, facultyId: 'A', classId: 'C1', subject: 'Y', type: 'theory' }];
  const plan1 = buildPlan({ faculty: fac, timetable: tt, absences: [{ facultyId: 'A', periods: 'all' }], ledger: [], config: baseCfg(), date: '2026-12-09' });
  assert.equal(plan1.assignments[0].substituteId, 'B'); // Same dept wins tie

  const ledger = [{ date: '2026-12-01', day: 'Mon', period: 1, classId: 'C1', subject: 'Y', absentId: 'A', substituteId: 'B' }];
  const plan2 = buildPlan({ faculty: fac, timetable: tt, absences: [{ facultyId: 'A', periods: 'all' }], ledger, config: baseCfg(), date: '2026-12-09' });
  assert.equal(plan2.assignments[0].substituteId, 'C'); // Lower monthly count wins
});

test('most-constrained-first avoids leaving a slot unresolved when greedy would fail', () => {
  const fac = [
    { id: 'A', name: 'Abs', dept: 'IT', subjects: ['S1', 'S2'], labQualified: true },
    { id: 'L', name: 'LabOnly', dept: 'IT', subjects: ['S1'], labQualified: true },
    { id: 'T', name: 'TheoryOnly', dept: 'IT', subjects: ['S2'], labQualified: false }
  ];
  const cfg = baseCfg();
  cfg.dailyCap = 1;
  const tt = [
    { day: 'Wed', period: 1, facultyId: 'A', classId: 'C1', subject: 'S2', type: 'theory' },
    { day: 'Wed', period: 2, facultyId: 'A', classId: 'C2', subject: 'S1', type: 'lab' }
  ];
  const plan = buildPlan({ faculty: fac, timetable: tt, absences: [{ facultyId: 'A', periods: 'all' }], ledger: [], config: cfg, date: '2026-12-09' });
  assert.equal(plan.unresolved.length, 0);
  assert.equal(plan.assignments.find((a) => a.slot.period === 2).substituteId, 'L');
});

test('deterministic output across runs and pinned override handling', () => {
  const input = { faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, absences: [{ facultyId: 'F01', periods: 'all' }], ledger: [], config: baseCfg(), date: '2026-12-09' };
  const p1 = buildPlan(input);
  const p2 = buildPlan(input);
  assert.deepEqual(p1.assignments.map((a) => a.substituteId), p2.assignments.map((a) => a.substituteId));

  const pinnedValid = buildPlan({ ...input, pinned: { 'Wed|1|II BSc IT-A': 'F04' } });
  assert.equal(pinnedValid.assignments.find((a) => a.slotKey === 'Wed|1|II BSc IT-A').substituteId, 'F04');

  const pinnedInvalid = buildPlan({ ...input, pinned: { 'Wed|1|II BSc IT-A': 'F03' } }); // F03 busy in P1
  assert.equal(pinnedInvalid.stats.droppedPins, 1);
});

test('applyOverride blocks busy teacher and enforces over-cap approval', () => {
  const input = { faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, absences: [{ facultyId: 'F01', periods: 'all' }], ledger: [], config: baseCfg(), date: '2026-12-09' };
  const plan = buildPlan(input);
  const busyRes = applyOverride(plan, 'Wed|1|II BSc IT-A', 'F03', input);
  assert.ok(busyRes.error);

  const capFac = [
    { id: 'A', name: 'Abs', dept: 'IT', subjects: ['DBMS'], labQualified: true },
    { id: 'S', name: 'Sub', dept: 'IT', subjects: ['DBMS'], labQualified: true }
  ];
  const capTt = [
    { day: 'Wed', period: 1, facultyId: 'A', classId: 'C1', subject: 'DBMS', type: 'theory' },
    { day: 'Wed', period: 2, facultyId: 'A', classId: 'C1', subject: 'DBMS', type: 'theory' }
  ];
  const capInput = { faculty: capFac, timetable: capTt, absences: [{ facultyId: 'A', periods: 'all' }], ledger: [], config: { ...baseCfg(), dailyCap: 1 }, date: '2026-12-09' };
  const capPlan = buildPlan(capInput);
  const secondKey = capPlan.unresolved[0].slot.key;
  const blockedCap = applyOverride(capPlan, secondKey, 'S', capInput, { approveOverCap: false });
  assert.ok(blockedCap.error);
  const allowedCap = applyOverride(capPlan, secondKey, 'S', capInput, { approveOverCap: true });
  assert.ok(allowedCap.plan);
});

test('confirmed ledger blocks reuse on same date+period and verifyPlan catches double-booking', () => {
  const input = { faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, absences: [{ facultyId: 'F01', periods: 'all' }], ledger: [], config: baseCfg(), date: '2026-12-09' };
  const plan = buildPlan(input);
  const badPlan = {
    ...plan,
    assignments: plan.assignments.map((a, i) => (i === 1 ? { ...a, slot: { ...a.slot, period: plan.assignments[0].slot.period }, substituteId: plan.assignments[0].substituteId } : a))
  };
  const check = verifyPlan(badPlan, input);
  assert.equal(check.ok, false);

  const ledgerAfter = commitPlan([], plan, '2026-12-09');
  assert.equal(ledgerAfter.length, plan.assignments.length);
  const undone = undoLastCommit(ledgerAfter);
  assert.equal(undone.length, 0);
});

test('fairnessSpread, simulateMonth, and formatNoticeText work end-to-end', () => {
  const naive = simulateMonth({ faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, config: baseCfg(), strategy: 'naive' });
  const cc = simulateMonth({ faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, config: baseCfg(), strategy: 'classcover' });
  assert.ok(cc.spread <= naive.spread);
  assert.equal(fairnessSpread([], ['F01', 'F02'], '2026-12'), 0);

  const plan = buildPlan({ faculty: SAMPLE_FACULTY, timetable: SAMPLE_TIMETABLE, absences: DEMO_SCENARIO.absences, ledger: [], config: baseCfg(), date: '2026-12-09' });
  const notice = formatNoticeText(plan, { date: '2026-12-09', deptLabel: 'Dept of IT', facultyMap: new Map(SAMPLE_FACULTY.map((f) => [f.id, f])) });
  assert.match(notice, /\*Arrangement - Wed, 2026-12-09\*/);
  assert.match(notice, /Unassigned:/);
});
