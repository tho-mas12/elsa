import type {
  AbsenceReason, DailyAbsenceRecord, DailySubstitution,
  OrderSlotEntry, StaffProfile
} from './types';

export interface CandidateMatch {
  staff: StaffProfile | null;
  combineWithClassId?: string;
  tier: 'same-subject' | 'other-free' | 'combine-class' | 'unresolved';
  score: number;
  explanation: string;
}

/**
 * Analyze all staff timetables for (date, dayOrder, hour) and return ranked
 * alternatives:
 * 1) Same-subject free staff (lowest past substitutions first)
 * 2) Other free staff (same dept + lowest substitutions)
 * 3) Combine-Class fallback ONLY if zero free staff are available
 */
export function findAlternativeStaff(params: {
  slot: OrderSlotEntry;
  date: string;
  staff: StaffProfile[];
  timetable: OrderSlotEntry[];
  absences: DailyAbsenceRecord[];
  substitutions: DailySubstitution[];
}): CandidateMatch[] {
  const { slot, date, staff, timetable, absences, substitutions } = params;

  const isAbsentAtHour = (staffId: string) =>
    absences.some((a) =>
      a.date === date &&
      a.staffId === staffId &&
      (a.hours === 'all' || a.hours.includes(slot.hour))
    );

  const isTeachingAtOrderHour = (staffId: string) =>
    timetable.some((t) =>
      t.dayOrder === slot.dayOrder &&
      t.hour === slot.hour &&
      t.staffId === staffId
    );

  const isAlreadySubstituting = (staffId: string) =>
    substitutions.some((s) =>
      s.date === date &&
      s.hour === slot.hour &&
      s.substituteStaffId === staffId
    );

  const subCountOf = (staffId: string) =>
    substitutions.filter((s) => s.substituteStaffId === staffId).length;

  const absentFac = staff.find((s) => s.id === slot.staffId);
  const freeStaff = staff.filter((s) =>
    s.enabled &&
    s.id !== slot.staffId &&
    !isAbsentAtHour(s.id) &&
    !isTeachingAtOrderHour(s.id) &&
    !isAlreadySubstituting(s.id) &&
    (slot.type !== 'lab' || s.labQualified)
  );

  if (freeStaff.length > 0) {
    const matches: CandidateMatch[] = freeStaff.map((s) => {
      const sameSubject = s.subjects.some((sub) => sub.toLowerCase() === slot.subject.toLowerCase());
      const sameDept = absentFac ? s.dept === absentFac.dept : true;
      const count = subCountOf(s.id);
      const tier = sameSubject ? 'same-subject' : 'other-free';
      const score = (sameSubject ? 0 : 100) + count * 10 + (sameDept ? 0 : 5);
      const explanation = sameSubject
        ? `Priority 1: Teaches ${slot.subject}, free in Order ${slot.dayOrder} H${slot.hour} (${count} prior subs)`
        : `Priority 2: Free in Order ${slot.dayOrder} H${slot.hour}, ${sameDept ? 'same dept' : s.dept} (${count} prior subs)`;
      return { staff: s, tier, score, explanation };
    });
    return matches.sort((a, b) => a.score - b.score || (a.staff!.name.localeCompare(b.staff!.name)));
  }

  // Priority 3: Combine-class fallback ONLY when NO free staff are available
  const parallel = timetable.find((t) =>
    t.dayOrder === slot.dayOrder &&
    t.hour === slot.hour &&
    t.classId !== slot.classId &&
    t.subject.toLowerCase() === slot.subject.toLowerCase() &&
    !isAbsentAtHour(t.staffId)
  );
  if (parallel) {
    const host = staff.find((s) => s.id === parallel.staffId) || null;
    return [{
      staff: host,
      combineWithClassId: parallel.classId,
      tier: 'combine-class',
      score: 500,
      explanation: `No free staff in H${slot.hour} — Combine with ${parallel.classId} (${parallel.subject} by ${host?.code || parallel.staffId})`
    }];
  }

  return [{
    staff: null,
    tier: 'unresolved',
    score: 999,
    explanation: `No free staff & no parallel ${slot.subject} class in Order ${slot.dayOrder} H${slot.hour}`
  }];
}

export function generateSubstitutionsForAbsence(params: {
  absence: DailyAbsenceRecord;
  reason: AbsenceReason;
  staff: StaffProfile[];
  timetable: OrderSlotEntry[];
  absences: DailyAbsenceRecord[];
  existingSubs: DailySubstitution[];
}): DailySubstitution[] {
  const { absence, staff, timetable, absences, existingSubs } = params;
  const affected = timetable.filter((t) =>
    t.dayOrder === absence.dayOrder &&
    t.staffId === absence.staffId &&
    (absence.hours === 'all' || absence.hours.includes(t.hour))
  );

  const created: DailySubstitution[] = [];
  for (const slot of affected) {
    const allSubs = [...existingSubs, ...created];
    const matches = findAlternativeStaff({
      slot,
      date: absence.date,
      staff,
      timetable,
      absences,
      substitutions: allSubs
    });
    const best = matches[0];
    created.push({
      id: `SUB-${Date.now()}-${slot.classId}-${slot.hour}`,
      date: absence.date,
      dayOrder: absence.dayOrder,
      classId: slot.classId,
      hour: slot.hour,
      subject: slot.subject,
      absentStaffId: absence.staffId,
      reason: absence.reason,
      substituteStaffId: best.tier === 'combine-class' || best.tier === 'unresolved' ? null : best.staff?.id || null,
      combineWithClassId: best.combineWithClassId,
      explanation: best.explanation,
      priorityTier: best.tier
    });
  }
  return created;
}
