export type Role = 'admin' | 'hod' | 'staff' | 'rep';

export type AbsenceReason = 'leave' | 'meeting';

export interface HodAccount {
  id: string;
  name: string;
  dept: string;
  userId: string;
  password: string;
  enabled: boolean;
  canEditTimetable: boolean;
}

export interface StaffProfile {
  id: string;
  code: string;
  name: string;
  dept: string;
  designation: string;
  mobile: string;
  subjects: string[];
  labQualified: boolean;
  userId: string;
  password: string;
  enabled: boolean;
}

export interface StudentRepAccount {
  id: string;
  name: string;
  classId: string;
  mobile: string;
  userId: string;
  password: string;
  createdByStaffId: string;
  enabled: boolean;
}

export interface DeptScheduleConfig {
  dept: string;
  totalHours: number;
  breakAfterHour: number;
  breakLabel: string;
  hourTimings: string[];
  dayOrders: string[];
}

export interface ClassSection {
  id: string;
  dept: string;
  year: string;
  section: string;
}

export interface OrderSlotEntry {
  classId: string;
  dayOrder: string;
  hour: number;
  subject: string;
  staffId: string;
  type: 'theory' | 'lab';
}

export interface DailyAbsenceRecord {
  id: string;
  date: string;
  dayOrder: string;
  staffId: string;
  reason: AbsenceReason;
  note: string;
  hours: 'all' | number[];
}

export interface DailySubstitution {
  id: string;
  date: string;
  dayOrder: string;
  classId: string;
  hour: number;
  subject: string;
  absentStaffId: string;
  reason: AbsenceReason;
  substituteStaffId: string | null;
  combineWithClassId?: string;
  explanation: string;
  priorityTier: 'same-subject' | 'other-free' | 'combine-class' | 'unresolved';
}
