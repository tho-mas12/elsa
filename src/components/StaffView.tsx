import { useState } from 'react';
import type {
  ClassSection, DailyAbsenceRecord, DailySubstitution, DeptScheduleConfig,
  OrderSlotEntry, StaffProfile, StudentRepAccount
} from '../types';

interface Props {
  me: StaffProfile;
  staff: StaffProfile[];
  classes: ClassSection[];
  reps: StudentRepAccount[];
  deptConfigs: DeptScheduleConfig[];
  timetable: OrderSlotEntry[];
  absences: DailyAbsenceRecord[];
  substitutions: DailySubstitution[];
  activeDate: string;
  onAddRep: (rep: StudentRepAccount) => void;
}

export function StaffView({
  me, staff, classes, reps, deptConfigs, timetable,
  absences, substitutions, activeDate, onAddRep
}: Props) {
  const [repName, setRepName] = useState('');
  const [repClass, setRepClass] = useState(classes[0]?.id || '');
  const [repMobile, setRepMobile] = useState('');
  const [repUser, setRepUser] = useState('');
  const [repPass, setRepPass] = useState('');
  const [repMsg, setRepMsg] = useState('');

  const cfg = deptConfigs.find((d) => d.dept === me.dept) || deptConfigs[0];
  const myAbsences = absences.filter((a) => a.staffId === me.id);
  const coveredForMe = substitutions.filter((s) => s.absentStaffId === me.id);
  const myCoverDuties = substitutions.filter((s) => s.substituteStaffId === me.id);
  const staffMap = new Map(staff.map((s) => [s.id, s]));

  const handleCreateRep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repName.trim() || !repUser.trim() || !repPass.trim() || !repClass) return;
    onAddRep({
      id: `REP-${Date.now()}`,
      name: repName.trim(),
      classId: repClass,
      mobile: repMobile.trim() || 'N/A',
      userId: repUser.trim(),
      password: repPass.trim(),
      createdByStaffId: me.id,
      enabled: true
    });
    setRepName(''); setRepMobile(''); setRepUser(''); setRepPass('');
    setRepMsg(`Student Rep login created for ${repClass}.`);
  };

  return (
    <div>
      <div className="glass-card">
        <div className="row-flex" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0 }}>{me.name} ({me.code})</h2>
            <p className="muted">{me.dept} | {me.designation} | Mobile: {me.mobile} | Subjects: {me.subjects.join(', ')}</p>
          </div>
          <span className="badge badge-green">Substitutions Done: {myCoverDuties.length}</span>
        </div>
      </div>

      <div className="glass-card">
        <h3>My Hour-Wise Day-Order Timetable</h3>
        <div className="tt-wrap">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Order</th>
                {cfg.hourTimings.map((t, i) => (
                  <th key={i}>Hour {i + 1}<br /><small>{t}</small></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cfg.dayOrders.map((ord) => (
                <tr key={ord}>
                  <td><strong>{ord}</strong></td>
                  {cfg.hourTimings.map((_, idx) => {
                    const h = idx + 1;
                    const slot = timetable.find((t) => t.dayOrder === ord && t.hour === h && t.staffId === me.id);
                    const subbed = coveredForMe.find((s) => s.date === activeDate && s.dayOrder === ord && s.hour === h);
                    const cls = subbed ? (subbed.reason === 'leave' ? 'cell-leave' : 'cell-meeting') : '';
                    return (
                      <td key={h} className={cls}>
                        {slot ? (
                          <div>
                            <strong>{slot.subject}</strong>
                            <div className="muted">{slot.classId}</div>
                            {subbed && (
                              <div className="badge badge-blue" style={{ marginTop: 4 }}>
                                {subbed.substituteStaffId
                                  ? `Represented by ${staffMap.get(subbed.substituteStaffId)?.name}`
                                  : `Combined w/ ${subbed.combineWithClassId}`}
                              </div>
                            )}
                          </div>
                        ) : 'Free'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="glass-card">
          <h3>My Leave Status &amp; Who Represented Me</h3>
          {myAbsences.length === 0 ? <p className="muted">No leave or meeting records.</p> : (
            myAbsences.map((a) => {
              const repsList = coveredForMe.filter((c) => c.date === a.date && c.dayOrder === a.dayOrder);
              return (
                <div key={a.id} className={`staff-card ${a.reason === 'leave' ? 'status-leave' : 'status-meeting'}`} style={{ marginBottom: 10 }}>
                  <div className="row-flex" style={{ justifyContent: 'space-between' }}>
                    <strong>{a.date} (Order {a.dayOrder})</strong>
                    <span className={`badge ${a.reason === 'leave' ? 'badge-red' : 'badge-yellow'}`}>
                      {a.reason === 'leave' ? 'Leave' : 'Meeting / Event'}
                    </span>
                  </div>
                  <p className="muted">{a.note} — Hours: {a.hours === 'all' ? 'Whole Day' : a.hours.map((h) => `H${h}`).join(', ')}</p>
                  {repsList.map((r) => (
                    <div key={r.id} style={{ fontSize: '0.84rem', marginTop: 4 }}>
                      • Hour {r.hour} ({r.classId} — {r.subject}):{' '}
                      <strong>
                        {r.substituteStaffId
                          ? `${staffMap.get(r.substituteStaffId)?.name} (${staffMap.get(r.substituteStaffId)?.mobile})`
                          : `Combined with ${r.combineWithClassId}`}
                      </strong>
                    </div>
                  ))}
                </div>
              );
            })
          )}
        </div>

        <div className="glass-card">
          <h3>Substitution Duties Assigned to Me</h3>
          {myCoverDuties.length === 0 ? <p className="muted">No cover duties assigned.</p> : (
            myCoverDuties.map((d) => (
              <div key={d.id} className="staff-card status-present" style={{ marginBottom: 10 }}>
                <strong>{d.date} (Order {d.dayOrder}, Hour {d.hour})</strong>
                <div>{d.classId} — <strong>{d.subject}</strong></div>
                <div className="muted">Representing {staffMap.get(d.absentStaffId)?.name} ({d.reason})</div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: 16 }}>
        <h3>Create Student Representative Login</h3>
        <p className="muted">Student Reps can view their class timetable and live substitute faculty contact details.</p>
        <form onSubmit={handleCreateRep}>
          <div className="form-grid">
            <label className="field">Student Rep Name<input value={repName} onChange={(e) => setRepName(e.target.value)} placeholder="e.g. Karthik R" required /></label>
            <label className="field">Class / Section
              <select value={repClass} onChange={(e) => setRepClass(e.target.value)}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.id}</option>)}
              </select>
            </label>
            <label className="field">Mobile Number<input value={repMobile} onChange={(e) => setRepMobile(e.target.value)} placeholder="+91 98..." /></label>
            <label className="field">User ID<input value={repUser} onChange={(e) => setRepUser(e.target.value)} placeholder="rep_csa" required /></label>
            <label className="field">Password<input type="password" value={repPass} onChange={(e) => setRepPass(e.target.value)} required /></label>
          </div>
          <div className="row-flex">
            <button type="submit" className="btn">Create Student Rep Account</button>
            {repMsg && <span className="badge badge-green">{repMsg}</span>}
          </div>
        </form>
        {reps.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <strong>Active Student Reps ({reps.length}):</strong>{' '}
            {reps.map((r) => `${r.name} [${r.classId}: ${r.userId}]`).join(' • ')}
          </div>
        )}
      </div>
    </div>
  );
}
