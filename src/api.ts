import type {
  ClassSection, DailyAbsenceRecord, DailySubstitution,
  DeptScheduleConfig, HodAccount, OrderSlotEntry, StaffProfile, StudentRepAccount
} from './types';

async function postJson(url: string, body: unknown): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchServerState() {
  try {
    const res = await fetch('/api/state');
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export const syncHod = (h: HodAccount) => postJson('/api/hods', h);
export const syncStaff = (s: StaffProfile) => postJson('/api/staff', s);
export const syncRep = (r: StudentRepAccount) => postJson('/api/reps', r);
export const syncDeptConfig = (c: DeptScheduleConfig) => postJson('/api/dept-config', c);
export const syncClass = (c: ClassSection) => postJson('/api/classes', c);
export const syncTimetableSlot = (t: OrderSlotEntry) => postJson('/api/timetable', t);
export const syncAllocations = (absence: DailyAbsenceRecord | null, substitutions: DailySubstitution[]) =>
  postJson('/api/allocations', { absence, substitutions });
