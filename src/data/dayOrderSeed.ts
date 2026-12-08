import type {
  ClassSection, DailyAbsenceRecord, DailySubstitution,
  DeptScheduleConfig, HodAccount, OrderSlotEntry, StaffProfile, StudentRepAccount
} from '../types';

export const ADMIN_CREDENTIALS = { userId: 'admin', password: '123', name: 'College Administrator' };

export const SEED_HODS: HodAccount[] = [
  { id: 'HOD-CS', name: 'Dr. M. Arockiam', dept: 'Computer Science', userId: 'hod_cs', password: '123', enabled: true, canEditTimetable: true },
  { id: 'HOD-IT', name: 'Dr. A. Xavier', dept: 'Information Technology', userId: 'hod_it', password: '123', enabled: true, canEditTimetable: true }
];

export const SEED_STAFF: StaffProfile[] = [
  { id: 'S-IRM', code: 'IRM', name: 'Prof. I. R. Maria', dept: 'Computer Science', designation: 'Assoc. Prof', mobile: '+91 98421 10001', subjects: ['OR', 'WAD Lab'], labQualified: true, userId: 'irm', password: '123', enabled: true },
  { id: 'S-SR', code: 'SR', name: 'Prof. S. Ramesh', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10002', subjects: ['CN', 'Hardware Lab', 'WAD Lab'], labQualified: true, userId: 'sr', password: '123', enabled: true },
  { id: 'S-JR', code: 'JR', name: 'Dr. J. Roselin', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10003', subjects: ['OS', 'CN'], labQualified: true, userId: 'jr', password: '123', enabled: true },
  { id: 'S-SE', code: 'SE', name: 'Prof. S. Elango', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10004', subjects: ['GE', 'OS'], labQualified: false, userId: 'se', password: '123', enabled: true },
  { id: 'S-MMA', code: 'MMA', name: 'Dr. M. Mohamed Ali', dept: 'Computer Science', designation: 'Assoc. Prof', mobile: '+91 98421 10005', subjects: ['WAD', 'WAD Lab'], labQualified: true, userId: 'mma', password: '123', enabled: true },
  { id: 'S-VS', code: 'VS', name: 'Ms. V. Sandhya', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10006', subjects: ['Soft Skills', 'Hardware Lab'], labQualified: true, userId: 'vs', password: '123', enabled: true },
  { id: 'S-SSP', code: 'SSP', name: 'Mr. S. Sathish Prabhu', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10007', subjects: ['Soft Skills', 'OR'], labQualified: true, userId: 'ssp', password: '123', enabled: true },
  { id: 'S-KS', code: 'KS', name: 'Dr. K. Selvam', dept: 'Computer Science', designation: 'Prof', mobile: '+91 98421 10008', subjects: ['Hardware Lab', 'CN'], labQualified: true, userId: 'ks', password: '123', enabled: true },
  { id: 'S-AB', code: 'AB', name: 'Ms. A. Banu', dept: 'Computer Science', designation: 'Asst. Prof', mobile: '+91 98421 10009', subjects: ['Hardware Lab', 'GE'], labQualified: true, userId: 'ab', password: '123', enabled: true }
];

export const SEED_REPS: StudentRepAccount[] = [
  { id: 'REP-CSB', name: 'Arun Kumar (Rep)', classId: "III B.Sc. CS 'B'", mobile: '+91 90031 55001', userId: 'rep_csb', password: '123', createdByStaffId: 'S-SR', enabled: true }
];

export const SEED_DEPT_CONFIGS: DeptScheduleConfig[] = [
  {
    dept: 'Computer Science',
    totalHours: 5,
    breakAfterHour: 3,
    breakLabel: 'TEA BREAK',
    hourTimings: ['1.45-2.40pm', '2.40-3.35pm', '3.35-4.30pm', '4.30-5.40pm', '5.40-6.30pm'],
    dayOrders: ['A', 'B', 'C', 'D', 'E', 'F']
  },
  {
    dept: 'Information Technology',
    totalHours: 5,
    breakAfterHour: 3,
    breakLabel: 'BREAK',
    hourTimings: ['09:00-09:55', '09:55-10:50', '10:50-11:45', '12:05-01:00', '01:00-01:55'],
    dayOrders: ['A', 'B', 'C', 'D', 'E', 'F']
  }
];

export const SEED_CLASSES: ClassSection[] = [
  { id: "I B.Sc. CS 'A'", dept: 'Computer Science', year: 'I Year', section: 'A' },
  { id: "II B.Sc. CS 'A'", dept: 'Computer Science', year: 'II Year', section: 'A' },
  { id: "III B.Sc. CS 'A'", dept: 'Computer Science', year: 'III Year', section: 'A' },
  { id: "III B.Sc. CS 'B'", dept: 'Computer Science', year: 'III Year', section: 'B' }
];

export const SEED_TIMETABLE: OrderSlotEntry[] = [
  { classId: "III B.Sc. CS 'B'", dayOrder: 'A', hour: 1, subject: 'OR', staffId: 'S-IRM', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'A', hour: 2, subject: 'CN', staffId: 'S-SR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'A', hour: 3, subject: 'OS', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'A', hour: 4, subject: 'GE', staffId: 'S-SE', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'A', hour: 5, subject: 'OS', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'B', hour: 1, subject: 'OR', staffId: 'S-IRM', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'B', hour: 2, subject: 'CN', staffId: 'S-SR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'B', hour: 3, subject: 'Soft Skills', staffId: 'S-VS', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'B', hour: 4, subject: 'Soft Skills', staffId: 'S-SSP', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'B', hour: 5, subject: 'WAD', staffId: 'S-MMA', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'C', hour: 1, subject: 'Hardware Lab', staffId: 'S-KS', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'C', hour: 2, subject: 'Hardware Lab', staffId: 'S-KS', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'C', hour: 3, subject: 'Hardware Lab', staffId: 'S-KS', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'C', hour: 4, subject: 'WAD', staffId: 'S-MMA', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'C', hour: 5, subject: 'GE', staffId: 'S-SE', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'D', hour: 1, subject: 'OR', staffId: 'S-IRM', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'D', hour: 2, subject: 'CN', staffId: 'S-SR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'D', hour: 3, subject: 'WAD', staffId: 'S-MMA', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'D', hour: 4, subject: 'OS', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'D', hour: 5, subject: 'CN', staffId: 'S-SR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'E', hour: 1, subject: 'WAD Lab', staffId: 'S-MMA', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'E', hour: 2, subject: 'WAD Lab', staffId: 'S-MMA', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'E', hour: 3, subject: 'WAD Lab', staffId: 'S-MMA', type: 'lab' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'E', hour: 4, subject: 'GE', staffId: 'S-SE', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'E', hour: 5, subject: 'OS', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'F', hour: 1, subject: 'GE', staffId: 'S-SE', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'F', hour: 2, subject: 'OR', staffId: 'S-IRM', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'F', hour: 3, subject: 'OS', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'F', hour: 4, subject: 'WAD', staffId: 'S-MMA', type: 'theory' },
  { classId: "III B.Sc. CS 'B'", dayOrder: 'F', hour: 5, subject: 'CN', staffId: 'S-SR', type: 'theory' },
  { classId: "III B.Sc. CS 'A'", dayOrder: 'A', hour: 1, subject: 'CN', staffId: 'S-JR', type: 'theory' },
  { classId: "III B.Sc. CS 'A'", dayOrder: 'A', hour: 2, subject: 'OR', staffId: 'S-SSP', type: 'theory' },
  { classId: "III B.Sc. CS 'A'", dayOrder: 'A', hour: 3, subject: 'WAD', staffId: 'S-MMA', type: 'theory' },
  { classId: "III B.Sc. CS 'A'", dayOrder: 'A', hour: 4, subject: 'OR', staffId: 'S-IRM', type: 'theory' },
  { classId: "III B.Sc. CS 'A'", dayOrder: 'A', hour: 5, subject: 'GE', staffId: 'S-AB', type: 'theory' },
  { classId: "II B.Sc. CS 'A'", dayOrder: 'A', hour: 1, subject: 'Soft Skills', staffId: 'S-VS', type: 'theory' },
  { classId: "II B.Sc. CS 'A'", dayOrder: 'A', hour: 2, subject: 'GE', staffId: 'S-AB', type: 'theory' },
  { classId: "I B.Sc. CS 'A'", dayOrder: 'A', hour: 1, subject: 'Hardware Lab', staffId: 'S-KS', type: 'lab' },
  { classId: "I B.Sc. CS 'A'", dayOrder: 'A', hour: 3, subject: 'CN', staffId: 'S-SR', type: 'theory' }
];

export const SEED_ABSENCES: DailyAbsenceRecord[] = [
  { id: 'ABS-1', date: '2026-12-08', dayOrder: 'A', staffId: 'S-SR', reason: 'leave', note: 'Medical Leave', hours: 'all' },
  { id: 'ABS-2', date: '2026-12-08', dayOrder: 'A', staffId: 'S-SE', reason: 'meeting', note: 'IQAC Board Meeting (H4 only)', hours: [4] }
];

export const SEED_SUBSTITUTIONS: DailySubstitution[] = [
  {
    id: 'SUB-1', date: '2026-12-08', dayOrder: 'A', classId: "III B.Sc. CS 'B'", hour: 2,
    subject: 'CN', absentStaffId: 'S-SR', reason: 'leave', substituteStaffId: 'S-JR',
    explanation: 'Priority 1: Same subject (CN) & free in Order A Hour 2', priorityTier: 'same-subject'
  },
  {
    id: 'SUB-2', date: '2026-12-08', dayOrder: 'A', classId: "III B.Sc. CS 'B'", hour: 4,
    subject: 'GE', absentStaffId: 'S-SE', reason: 'meeting', substituteStaffId: 'S-AB',
    explanation: 'Priority 1: Same subject (GE) & free in Order A Hour 4', priorityTier: 'same-subject'
  }
];
