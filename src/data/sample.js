/**
 * Static representative sample dataset for ClassCover.
 * 12 faculty across 3 departments (IT, CS, Maths), 6 year-wise classes,
 * Mon-Fri x 7 periods (~70% teacher load), and department-customizable timings.
 */

export const DEFAULT_PERIOD_TIMINGS = [
  '09:00-09:50',
  '09:50-10:40',
  '10:55-11:45',
  '11:45-12:35',
  '13:30-14:20',
  '14:20-15:10',
  '15:10-16:00'
];

export const SAMPLE_CONFIG = {
  institution: "St. Joseph's College (Autonomous), Tiruchirappalli",
  periodsPerDay: 7,
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  dailyCap: 3,
  labRequiresQualified: true,
  weights: { fairness: 10, dept: 6, subject: 3, load: 4 },
  deptSettings: {
    IT: {
      hodName: 'Dr. A. Xavier',
      hodEditEnabled: true,
      periodsPerDay: 7,
      timings: [...DEFAULT_PERIOD_TIMINGS]
    },
    CS: {
      hodName: 'Dr. R. Kavitha',
      hodEditEnabled: true,
      periodsPerDay: 7,
      timings: [
        '08:45-09:35', '09:35-10:25', '10:40-11:30',
        '11:30-12:20', '13:15-14:05', '14:05-14:55', '14:55-15:45'
      ]
    },
    Maths: {
      hodName: 'Dr. S. Balaji',
      hodEditEnabled: true,
      periodsPerDay: 7,
      timings: [...DEFAULT_PERIOD_TIMINGS]
    }
  }
};

export const SAMPLE_CLASSES = [
  { id: 'I BSc IT-A', dept: 'IT', year: 'I', section: 'A' },
  { id: 'II BSc IT-A', dept: 'IT', year: 'II', section: 'A' },
  { id: 'III BSc IT-A', dept: 'IT', year: 'III', section: 'A' },
  { id: 'II BSc CS-A', dept: 'CS', year: 'II', section: 'A' },
  { id: 'III BSc CS-B', dept: 'CS', year: 'III', section: 'B' },
  { id: 'II BSc Maths-A', dept: 'Maths', year: 'II', section: 'A' }
];

export const SAMPLE_FACULTY = [
  { id: 'F01', name: 'Dr. A. Xavier', dept: 'IT', designation: 'HOD & Prof', subjects: ['DBMS', 'Cloud Computing', 'SQL Lab'], labQualified: true },
  { id: 'F02', name: 'Ms. P. Meena', dept: 'IT', designation: 'Asst. Prof', subjects: ['DBMS', 'Web Tech', 'Web Lab'], labQualified: true },
  { id: 'F03', name: 'Mr. K. Arjun', dept: 'IT', designation: 'Asst. Prof', subjects: ['OS', 'Networks', 'Linux Lab'], labQualified: true },
  { id: 'F04', name: 'Ms. L. Divya', dept: 'IT', designation: 'Asst. Prof', subjects: ['Python', 'Data Structures'], labQualified: false },
  { id: 'F05', name: 'Dr. R. Kavitha', dept: 'CS', designation: 'HOD & Prof', subjects: ['AI', 'Algorithms', 'Python Lab'], labQualified: true },
  { id: 'F06', name: 'Mr. V. Karthik', dept: 'CS', designation: 'Asst. Prof', subjects: ['Java', 'Software Engg', 'Java Lab'], labQualified: true },
  { id: 'F07', name: 'Ms. N. Priya', dept: 'CS', designation: 'Asst. Prof', subjects: ['Web Tech', 'UI/UX'], labQualified: false },
  { id: 'F08', name: 'Mr. S. Deepak', dept: 'CS', designation: 'Asst. Prof', subjects: ['Networks', 'Cyber Security'], labQualified: false },
  { id: 'F09', name: 'Dr. S. Balaji', dept: 'Maths', designation: 'HOD & Prof', subjects: ['Discrete Maths', 'Statistics'], labQualified: false },
  { id: 'F10', name: 'Ms. R. Anitha', dept: 'Maths', designation: 'Asst. Prof', subjects: ['Linear Algebra', 'Probability'], labQualified: false },
  { id: 'F11', name: 'Mr. M. Ganesh', dept: 'Maths', designation: 'Asst. Prof', subjects: ['Operations Research', 'Calculus'], labQualified: false },
  { id: 'F12', name: 'Ms. T. Shalini', dept: 'IT', designation: 'Asst. Prof', subjects: ['Software Engg', 'Web Tech'], labQualified: false }
];

// Build a deterministic conflict-free timetable across Mon-Fri, P1-P7.
// On Wed: F01 (Dr. A. Xavier) & F02 (Ms. P. Meena) are absent in demo scenario.
// In Wed P3, all remaining lab-qualified faculty (F03, F05, F06) are teaching,
// so F01's Wed P3 lab slot (SQL Lab) becomes an unresolved slot!
export const SAMPLE_TIMETABLE = [
  // --- MONDAY ---
  { day: 'Mon', period: 1, facultyId: 'F01', classId: 'II BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Mon', period: 1, facultyId: 'F04', classId: 'I BSc IT-A', subject: 'Python', type: 'theory' },
  { day: 'Mon', period: 1, facultyId: 'F05', classId: 'II BSc CS-A', subject: 'AI', type: 'theory' },
  { day: 'Mon', period: 1, facultyId: 'F06', classId: 'III BSc CS-B', subject: 'Java', type: 'theory' },
  { day: 'Mon', period: 1, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Discrete Maths', type: 'theory' },

  { day: 'Mon', period: 2, facultyId: 'F02', classId: 'II BSc IT-A', subject: 'Web Tech', type: 'theory' },
  { day: 'Mon', period: 2, facultyId: 'F03', classId: 'III BSc IT-A', subject: 'OS', type: 'theory' },
  { day: 'Mon', period: 2, facultyId: 'F07', classId: 'II BSc CS-A', subject: 'UI/UX', type: 'theory' },
  { day: 'Mon', period: 2, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Linear Algebra', type: 'theory' },

  { day: 'Mon', period: 3, facultyId: 'F01', classId: 'III BSc IT-A', subject: 'Cloud Computing', type: 'theory' },
  { day: 'Mon', period: 3, facultyId: 'F02', classId: 'I BSc IT-A', subject: 'Web Lab', type: 'lab' },
  { day: 'Mon', period: 3, facultyId: 'F08', classId: 'III BSc CS-B', subject: 'Cyber Security', type: 'theory' },
  { day: 'Mon', period: 3, facultyId: 'F11', classId: 'II BSc Maths-A', subject: 'Calculus', type: 'theory' },

  { day: 'Mon', period: 4, facultyId: 'F03', classId: 'II BSc IT-A', subject: 'Networks', type: 'theory' },
  { day: 'Mon', period: 4, facultyId: 'F04', classId: 'III BSc IT-A', subject: 'Data Structures', type: 'theory' },
  { day: 'Mon', period: 4, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Java Lab', type: 'lab' },

  { day: 'Mon', period: 5, facultyId: 'F12', classId: 'I BSc IT-A', subject: 'Software Engg', type: 'theory' },
  { day: 'Mon', period: 5, facultyId: 'F05', classId: 'III BSc CS-B', subject: 'Algorithms', type: 'theory' },
  { day: 'Mon', period: 5, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Statistics', type: 'theory' },

  { day: 'Mon', period: 6, facultyId: 'F04', classId: 'II BSc IT-A', subject: 'Python', type: 'theory' },
  { day: 'Mon', period: 6, facultyId: 'F07', classId: 'III BSc CS-B', subject: 'Web Tech', type: 'theory' },

  // --- TUESDAY ---
  { day: 'Tue', period: 1, facultyId: 'F02', classId: 'I BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Tue', period: 1, facultyId: 'F03', classId: 'II BSc IT-A', subject: 'OS', type: 'theory' },
  { day: 'Tue', period: 1, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Software Engg', type: 'theory' },
  { day: 'Tue', period: 1, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Probability', type: 'theory' },

  { day: 'Tue', period: 2, facultyId: 'F01', classId: 'III BSc IT-A', subject: 'SQL Lab', type: 'lab' },
  { day: 'Tue', period: 2, facultyId: 'F05', classId: 'III BSc CS-B', subject: 'Python Lab', type: 'lab' },
  { day: 'Tue', period: 2, facultyId: 'F11', classId: 'II BSc Maths-A', subject: 'Operations Research', type: 'theory' },

  { day: 'Tue', period: 3, facultyId: 'F04', classId: 'II BSc IT-A', subject: 'Data Structures', type: 'theory' },
  { day: 'Tue', period: 3, facultyId: 'F08', classId: 'II BSc CS-A', subject: 'Networks', type: 'theory' },
  { day: 'Tue', period: 3, facultyId: 'F12', classId: 'I BSc IT-A', subject: 'Web Tech', type: 'theory' },

  { day: 'Tue', period: 4, facultyId: 'F03', classId: 'III BSc IT-A', subject: 'Linux Lab', type: 'lab' },
  { day: 'Tue', period: 4, facultyId: 'F07', classId: 'III BSc CS-B', subject: 'UI/UX', type: 'theory' },
  { day: 'Tue', period: 4, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Discrete Maths', type: 'theory' },

  { day: 'Tue', period: 5, facultyId: 'F01', classId: 'I BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Tue', period: 5, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Java', type: 'theory' },

  { day: 'Tue', period: 6, facultyId: 'F02', classId: 'III BSc IT-A', subject: 'Web Tech', type: 'theory' },
  { day: 'Tue', period: 6, facultyId: 'F08', classId: 'III BSc CS-B', subject: 'Cyber Security', type: 'theory' },

  // --- WEDNESDAY (Demo Scenario Day: 2026-12-09) ---
  { day: 'Wed', period: 1, facultyId: 'F01', classId: 'II BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Wed', period: 1, facultyId: 'F03', classId: 'I BSc IT-A', subject: 'OS', type: 'theory' },
  { day: 'Wed', period: 1, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Java', type: 'theory' },
  { day: 'Wed', period: 1, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Statistics', type: 'theory' },

  { day: 'Wed', period: 2, facultyId: 'F02', classId: 'I BSc IT-A', subject: 'Web Tech', type: 'theory' },
  { day: 'Wed', period: 2, facultyId: 'F04', classId: 'III BSc IT-A', subject: 'Python', type: 'theory' },
  { day: 'Wed', period: 2, facultyId: 'F07', classId: 'III BSc CS-B', subject: 'Web Tech', type: 'theory' },
  { day: 'Wed', period: 2, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Linear Algebra', type: 'theory' },

  // Critical Wed P3: F01 has SQL Lab; all other lab-qualified (F03, F05, F06) are busy!
  { day: 'Wed', period: 3, facultyId: 'F01', classId: 'III BSc IT-A', subject: 'SQL Lab', type: 'lab' },
  { day: 'Wed', period: 3, facultyId: 'F03', classId: 'I BSc IT-A', subject: 'Linux Lab', type: 'lab' },
  { day: 'Wed', period: 3, facultyId: 'F05', classId: 'II BSc CS-A', subject: 'Python Lab', type: 'lab' },
  { day: 'Wed', period: 3, facultyId: 'F06', classId: 'III BSc CS-B', subject: 'Java Lab', type: 'lab' },
  { day: 'Wed', period: 3, facultyId: 'F11', classId: 'II BSc Maths-A', subject: 'Calculus', type: 'theory' },

  { day: 'Wed', period: 4, facultyId: 'F02', classId: 'II BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Wed', period: 4, facultyId: 'F08', classId: 'II BSc CS-A', subject: 'Networks', type: 'theory' },
  { day: 'Wed', period: 4, facultyId: 'F12', classId: 'I BSc IT-A', subject: 'Software Engg', type: 'theory' },

  { day: 'Wed', period: 5, facultyId: 'F01', classId: 'I BSc IT-A', subject: 'Cloud Computing', type: 'theory' },
  { day: 'Wed', period: 5, facultyId: 'F05', classId: 'III BSc CS-B', subject: 'AI', type: 'theory' },
  { day: 'Wed', period: 5, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Discrete Maths', type: 'theory' },

  { day: 'Wed', period: 6, facultyId: 'F02', classId: 'III BSc IT-A', subject: 'Web Lab', type: 'lab' },
  { day: 'Wed', period: 6, facultyId: 'F07', classId: 'II BSc CS-A', subject: 'UI/UX', type: 'theory' },

  { day: 'Wed', period: 7, facultyId: 'F04', classId: 'II BSc IT-A', subject: 'Data Structures', type: 'theory' },
  { day: 'Wed', period: 7, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Probability', type: 'theory' },

  // --- THURSDAY ---
  { day: 'Thu', period: 1, facultyId: 'F01', classId: 'I BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Thu', period: 1, facultyId: 'F05', classId: 'II BSc CS-A', subject: 'Algorithms', type: 'theory' },
  { day: 'Thu', period: 1, facultyId: 'F11', classId: 'II BSc Maths-A', subject: 'Operations Research', type: 'theory' },

  { day: 'Thu', period: 2, facultyId: 'F03', classId: 'III BSc IT-A', subject: 'Networks', type: 'theory' },
  { day: 'Thu', period: 2, facultyId: 'F06', classId: 'III BSc CS-B', subject: 'Software Engg', type: 'theory' },
  { day: 'Thu', period: 2, facultyId: 'F12', classId: 'II BSc IT-A', subject: 'Software Engg', type: 'theory' },

  { day: 'Thu', period: 3, facultyId: 'F02', classId: 'II BSc IT-A', subject: 'Web Lab', type: 'lab' },
  { day: 'Thu', period: 3, facultyId: 'F08', classId: 'III BSc CS-B', subject: 'Cyber Security', type: 'theory' },
  { day: 'Thu', period: 3, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Statistics', type: 'theory' },

  { day: 'Thu', period: 4, facultyId: 'F04', classId: 'I BSc IT-A', subject: 'Python', type: 'theory' },
  { day: 'Thu', period: 4, facultyId: 'F07', classId: 'II BSc CS-A', subject: 'Web Tech', type: 'theory' },

  { day: 'Thu', period: 5, facultyId: 'F03', classId: 'II BSc IT-A', subject: 'OS', type: 'theory' },
  { day: 'Thu', period: 5, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Linear Algebra', type: 'theory' },

  { day: 'Thu', period: 6, facultyId: 'F01', classId: 'III BSc IT-A', subject: 'Cloud Computing', type: 'theory' },
  { day: 'Thu', period: 6, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Java Lab', type: 'lab' },

  // --- FRIDAY ---
  { day: 'Fri', period: 1, facultyId: 'F02', classId: 'III BSc IT-A', subject: 'Web Tech', type: 'theory' },
  { day: 'Fri', period: 1, facultyId: 'F04', classId: 'II BSc IT-A', subject: 'Data Structures', type: 'theory' },
  { day: 'Fri', period: 1, facultyId: 'F05', classId: 'III BSc CS-B', subject: 'AI', type: 'theory' },
  { day: 'Fri', period: 1, facultyId: 'F09', classId: 'II BSc Maths-A', subject: 'Discrete Maths', type: 'theory' },

  { day: 'Fri', period: 2, facultyId: 'F01', classId: 'II BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Fri', period: 2, facultyId: 'F08', classId: 'II BSc CS-A', subject: 'Networks', type: 'theory' },
  { day: 'Fri', period: 2, facultyId: 'F11', classId: 'II BSc Maths-A', subject: 'Calculus', type: 'theory' },

  { day: 'Fri', period: 3, facultyId: 'F03', classId: 'I BSc IT-A', subject: 'OS', type: 'theory' },
  { day: 'Fri', period: 3, facultyId: 'F07', classId: 'III BSc CS-B', subject: 'UI/UX', type: 'theory' },
  { day: 'Fri', period: 3, facultyId: 'F12', classId: 'III BSc IT-A', subject: 'Web Tech', type: 'theory' },

  { day: 'Fri', period: 4, facultyId: 'F06', classId: 'II BSc CS-A', subject: 'Java', type: 'theory' },
  { day: 'Fri', period: 4, facultyId: 'F10', classId: 'II BSc Maths-A', subject: 'Probability', type: 'theory' },

  { day: 'Fri', period: 5, facultyId: 'F02', classId: 'I BSc IT-A', subject: 'DBMS', type: 'theory' },
  { day: 'Fri', period: 5, facultyId: 'F05', classId: 'II BSc CS-A', subject: 'Algorithms', type: 'theory' },

  { day: 'Fri', period: 6, facultyId: 'F04', classId: 'III BSc IT-A', subject: 'Python', type: 'theory' },
  { day: 'Fri', period: 6, facultyId: 'F12', classId: 'I BSc IT-A', subject: 'Software Engg', type: 'theory' }
];

export const SAMPLE_LEDGER = [
  { date: '2026-12-01', day: 'Mon', period: 2, classId: 'III BSc IT-A', subject: 'OS', absentId: 'F03', substituteId: 'F04' },
  { date: '2026-12-02', day: 'Tue', period: 3, classId: 'II BSc IT-A', subject: 'Data Structures', absentId: 'F04', substituteId: 'F03' },
  { date: '2026-12-03', day: 'Wed', period: 4, classId: 'II BSc CS-A', subject: 'Networks', absentId: 'F08', substituteId: 'F07' },
  { date: '2026-12-04', day: 'Thu', period: 1, classId: 'I BSc IT-A', subject: 'DBMS', absentId: 'F01', substituteId: 'F04' },
  { date: '2026-12-05', day: 'Fri', period: 5, classId: 'II BSc CS-A', subject: 'Algorithms', absentId: 'F05', substituteId: 'F06' }
];

export const DEMO_SCENARIO = {
  date: '2026-12-09',
  absences: [
    { facultyId: 'F01', periods: 'all' },
    { facultyId: 'F02', periods: 'all' }
  ]
};
