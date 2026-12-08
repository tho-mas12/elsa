import { useCallback, useEffect, useState } from 'react';
import {
  fetchServerState, syncAllocations, syncClass, syncDeptConfig,
  syncHod, syncRep, syncStaff, syncTimetableSlot
} from './api';
import { AdminView } from './components/AdminView';
import { AuraBackground } from './components/AuraBackground';
import { CollegeLogo } from './components/CollegeLogo';
import { HodView, type HodTab } from './components/HodView';
import { Icon } from './components/Icon';
import { LoginPage } from './components/LoginPage';
import { AvatarBadge, BootSplash, ConfettiBurst, ToastStack, type ToastMsg } from './components/MotionExtras';
import { StaffView } from './components/StaffView';
import { StudentRepView } from './components/StudentRepView';
import {
  ADMIN_CREDENTIALS, SEED_ABSENCES, SEED_CLASSES, SEED_DEPT_CONFIGS,
  SEED_HODS, SEED_REPS, SEED_STAFF, SEED_SUBSTITUTIONS, SEED_TIMETABLE
} from './data/dayOrderSeed';
import type {
  ClassSection, DailyAbsenceRecord, DailySubstitution,
  DeptScheduleConfig, HodAccount, OrderSlotEntry, Role, StaffProfile, StudentRepAccount
} from './types';

const STORAGE_KEY = 'elsa:v1:state';

interface Session {
  role: Role;
  userId: string;
  displayName: string;
  dept?: string;
  staffId?: string;
  repId?: string;
}

function loadInitial() {
  const defaults = {
    hods: SEED_HODS, staff: SEED_STAFF, reps: SEED_REPS,
    deptConfigs: SEED_DEPT_CONFIGS, classes: SEED_CLASSES,
    timetable: SEED_TIMETABLE, absences: SEED_ABSENCES, substitutions: SEED_SUBSTITUTIONS
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        return {
          hods: Array.isArray(p.hods) ? p.hods : defaults.hods,
          staff: Array.isArray(p.staff) ? p.staff : defaults.staff,
          reps: Array.isArray(p.reps) ? p.reps : defaults.reps,
          deptConfigs: Array.isArray(p.deptConfigs) && p.deptConfigs.length ? p.deptConfigs : defaults.deptConfigs,
          classes: Array.isArray(p.classes) ? p.classes : defaults.classes,
          timetable: Array.isArray(p.timetable) ? p.timetable : defaults.timetable,
          absences: Array.isArray(p.absences) ? p.absences : defaults.absences,
          substitutions: Array.isArray(p.substitutions) ? p.substitutions : defaults.substitutions
        };
      }
    }
  } catch { /* fall back to seed */ }
  return defaults;
}

export function App() {
  const init = loadInitial();
  const [session, setSession] = useState<Session | null>(null);
  const [hodTab, setHodTab] = useState<HodTab>('classes');
  const [activeDate, setActiveDate] = useState('2026-12-08');
  const [activeOrder, setActiveOrder] = useState('A');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const [hods, setHods] = useState<HodAccount[]>(init.hods);
  const [staff, setStaff] = useState<StaffProfile[]>(init.staff);
  const [reps, setReps] = useState<StudentRepAccount[]>(init.reps || SEED_REPS);
  const [deptConfigs, setDeptConfigs] = useState<DeptScheduleConfig[]>(init.deptConfigs);
  const [classes, setClasses] = useState<ClassSection[]>(init.classes);
  const [timetable, setTimetable] = useState<OrderSlotEntry[]>(init.timetable);
  const [absences, setAbsences] = useState<DailyAbsenceRecord[]>(init.absences);
  const [substitutions, setSubstitutions] = useState<DailySubstitution[]>(init.substitutions);

  const pushToast = useCallback((type: ToastMsg['type'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  useEffect(() => {
    fetchServerState().then((remote) => {
      if (!remote) return;
      if (Array.isArray(remote.hods) && remote.hods.length) setHods(remote.hods);
      if (Array.isArray(remote.staff) && remote.staff.length) setStaff(remote.staff);
      if (Array.isArray(remote.reps)) setReps(remote.reps);
      if (Array.isArray(remote.deptConfigs) && remote.deptConfigs.length) setDeptConfigs(remote.deptConfigs);
      if (Array.isArray(remote.classes) && remote.classes.length) setClasses(remote.classes);
      if (Array.isArray(remote.timetable) && remote.timetable.length) setTimetable(remote.timetable);
      if (Array.isArray(remote.absences)) setAbsences(remote.absences);
      if (Array.isArray(remote.substitutions)) setSubstitutions(remote.substitutions);
      setDbConnected(true);
    });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        hods, staff, reps, deptConfigs, classes, timetable, absences, substitutions
      }));
    } catch { /* ignore */ }
  }, [hods, staff, reps, deptConfigs, classes, timetable, absences, substitutions]);

  const handleLogin = (uid: string, pwd: string, remember: boolean): string | null => {
    let next: Session | null = null;
    if (uid === ADMIN_CREDENTIALS.userId && pwd === ADMIN_CREDENTIALS.password) {
      next = { role: 'admin', userId: uid, displayName: ADMIN_CREDENTIALS.name };
    } else {
      const hod = hods.find((h) => h.userId === uid && h.password === pwd);
      if (hod) {
        if (!hod.enabled) return 'HOD account is disabled by Admin.';
        next = { role: 'hod', userId: uid, displayName: hod.name, dept: hod.dept };
      } else {
        const st = staff.find((s) => s.userId === uid && s.password === pwd);
        if (st) {
          if (!st.enabled) return 'Staff access is disabled by Admin.';
          next = { role: 'staff', userId: uid, displayName: st.name, dept: st.dept, staffId: st.id };
        } else {
          const rep = reps.find((r) => r.userId === uid && r.password === pwd);
          if (rep) {
            if (!rep.enabled) return 'Student Rep access is disabled by Admin.';
            next = { role: 'rep', userId: uid, displayName: rep.name, repId: rep.id };
          }
        }
      }
    }
    if (!next) return 'Invalid User ID or Password.';

    try {
      if (remember) localStorage.setItem('elsa:v1:rememberUser', uid);
      else localStorage.removeItem('elsa:v1:rememberUser');
      sessionStorage.setItem('elsa:v1:displayName', next.displayName);
    } catch { /* ignore */ }

    setShowSplash(true);
    setTimeout(() => setShowSplash(false), 520);
    setSession(next);
    setMenuOpen(false);
    pushToast('success', `Signed in as ${next.displayName}`);
    return null;
  };

  if (!session) {
    return (
      <AuraBackground>
        <LoginPage onLogin={handleLogin} />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </AuraBackground>
    );
  }

  const activeDept = session.dept || 'Computer Science';
  const currentHod = hods.find((h) => h.dept === activeDept);
  const deptCfg = deptConfigs.find((d) => d.dept === activeDept) || deptConfigs[0];
  const deptStaff = staff.filter((s) => s.dept === activeDept);
  const deptClasses = classes.filter((c) => c.dept === activeDept);
  const loggedStaff = staff.find((s) => s.id === session.staffId);
  const loggedRep = reps.find((r) => r.id === session.repId);

  return (
    <AuraBackground>
      <BootSplash show={showSplash} />
      <ConfettiBurst active={confetti} />
      <header className="top-navbar">
        <div className="navbar-inner">
          <div className="brand">
            <CollegeLogo size={42} />
            <div>
              <h1>ELSA — Emergency Leave Staff Allocation</h1>
              <p>St. Joseph’s College (Autonomous){session.dept ? ` • ${session.dept}` : ''}</p>
            </div>
          </div>

          {session.role === 'hod' && (
            <nav className="nav-links" aria-label="HOD navigation">
              <button type="button" className={`pill-btn ${hodTab === 'classes' ? 'active' : ''}`} onClick={() => setHodTab('classes')}><Icon name="book" size={16} /> Year &amp; Class Timetables</button>
              <button type="button" className={`pill-btn ${hodTab === 'staff-create' ? 'active' : ''}`} onClick={() => setHodTab('staff-create')}><Icon name="user" size={16} /> Create Staff Profile</button>
              <button type="button" className={`pill-btn ${hodTab === 'staff-cards' ? 'active' : ''}`} onClick={() => setHodTab('staff-cards')}><Icon name="calendar" size={16} /> Staff Timetable Cards</button>
              <button type="button" className={`pill-btn ${hodTab === 'analysis' ? 'active' : ''}`} onClick={() => setHodTab('analysis')}><Icon name="chart-bars" size={16} /> HOD Staff Analysis</button>
            </nav>
          )}

          <div className="header-meta">
            <span className="meta-chip tabular-nums"><Icon name="calendar" size={14} /> {activeDate}</span>
            <span className="meta-chip"><Icon name="shield" size={14} /> {dbConnected ? 'Supabase Live' : 'Local Cache'}</span>
            <button type="button" className="avatar-btn" aria-expanded={menuOpen} aria-label="User menu" onClick={() => setMenuOpen((o) => !o)}>
              <AvatarBadge name={session.displayName} />
              <span>{session.role.toUpperCase()}</span>
            </button>
            {menuOpen && (
              <div className="avatar-menu" role="menu">
                <p className="eyebrow">Signed in as</p>
                <p className="muted mb-2">{session.displayName}</p>
                <button type="button" className="btn btn-danger btn-sm btn-full" onClick={() => { setSession(null); setMenuOpen(false); }}>
                  <Icon name="log-out" size={15} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="shell">
        {session.role === 'admin' && (
          <AdminView
            hods={hods}
            staff={staff}
            reps={reps}
            onAddHod={(h) => {
              setHods((prev) => [...prev, h]);
              void syncHod(h);
              if (!deptConfigs.some((d) => d.dept === h.dept)) {
                const cfg = { ...SEED_DEPT_CONFIGS[0], dept: h.dept };
                setDeptConfigs((prev) => [...prev, cfg]);
                void syncDeptConfig(cfg);
              }
              pushToast('success', `HOD login created for ${h.dept}`);
            }}
            onToggleHod={(id, field) => {
              setHods((prev) => prev.map((h) => {
                if (h.id !== id) return h;
                const next = { ...h, [field]: !h[field] };
                void syncHod(next);
                return next;
              }));
              pushToast('info', 'HOD access updated');
            }}
            onToggleStaffAccess={(id) => {
              setStaff((prev) => prev.map((s) => {
                if (s.id !== id) return s;
                const next = { ...s, enabled: !s.enabled };
                void syncStaff(next);
                return next;
              }));
              pushToast('info', 'Staff access updated');
            }}
            onToggleRepAccess={(id) => {
              setReps((prev) => prev.map((r) => {
                if (r.id !== id) return r;
                const next = { ...r, enabled: !r.enabled };
                void syncRep(next);
                return next;
              }));
              pushToast('info', 'Student Rep access updated');
            }}
          />
        )}

        {session.role === 'hod' && (
          <HodView
            subTab={hodTab}
            dept={activeDept}
            canEdit={currentHod ? currentHod.enabled && currentHod.canEditTimetable : true}
            staff={deptStaff}
            classes={deptClasses}
            deptConfig={deptCfg}
            timetable={timetable}
            absences={absences}
            substitutions={substitutions}
            activeDate={activeDate}
            activeOrder={activeOrder}
            onDateChange={setActiveDate}
            onOrderChange={setActiveOrder}
            onAddStaff={(s) => { setStaff((prev) => [...prev, s]); void syncStaff(s); pushToast('success', `Staff profile ${s.code} created`); }}
            onAddClass={(c) => { setClasses((prev) => (prev.some((x) => x.id === c.id) ? prev : [...prev, c])); void syncClass(c); pushToast('success', `Added ${c.id}`); }}
            onUpdateDeptConfig={(cfg) => { setDeptConfigs((prev) => prev.map((d) => (d.dept === cfg.dept ? cfg : d))); void syncDeptConfig(cfg); pushToast('success', 'Department schedule saved'); }}
            onUpsertSlot={(slot) => {
              setTimetable((prev) => [...prev.filter((t) => !(t.classId === slot.classId && t.dayOrder === slot.dayOrder && t.hour === slot.hour)), slot]);
              void syncTimetableSlot(slot);
              pushToast('success', `Updated ${slot.classId} Order ${slot.dayOrder} H${slot.hour}`);
            }}
            onApplyAbsenceAndSubs={(abs, subs) => {
              setAbsences((prev) => [...prev.filter((a) => !(a.date === abs.date && a.dayOrder === abs.dayOrder && a.staffId === abs.staffId)), abs]);
              setSubstitutions((prev) => [...prev.filter((s) => !(s.date === abs.date && s.dayOrder === abs.dayOrder && s.absentStaffId === abs.staffId)), ...subs]);
              void syncAllocations(abs, subs);
              setConfetti(true); setTimeout(() => setConfetti(false), 1200);
              pushToast('success', `Allocated ${subs.length} substitute slot(s) for ${abs.date}`);
            }}
            onOverrideSub={(sub) => {
              setSubstitutions((prev) => [...prev.filter((s) => !(s.date === sub.date && s.dayOrder === sub.dayOrder && s.classId === sub.classId && s.hour === sub.hour)), sub]);
              void syncAllocations(null, [sub]);
              setConfetti(true); setTimeout(() => setConfetti(false), 1200);
              pushToast('success', `Assigned substitute for Order ${sub.dayOrder} H${sub.hour}`);
            }}
          />
        )}

        {session.role === 'staff' && loggedStaff && (
          <StaffView
            me={loggedStaff}
            staff={staff}
            classes={classes}
            reps={reps}
            deptConfigs={deptConfigs}
            timetable={timetable}
            absences={absences}
            substitutions={substitutions}
            activeDate={activeDate}
            onAddRep={(rep) => { setReps((prev) => [...prev, rep]); void syncRep(rep); pushToast('success', `Student Rep ${rep.userId} created`); }}
          />
        )}

        {session.role === 'rep' && loggedRep && (
          <StudentRepView
            rep={loggedRep}
            staff={staff}
            deptConfigs={deptConfigs}
            timetable={timetable}
            substitutions={substitutions}
            activeDate={activeDate}
            activeOrder={activeOrder}
            onDateChange={setActiveDate}
            onOrderChange={setActiveOrder}
          />
        )}
      </div>
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </AuraBackground>
  );
}
export default App;
