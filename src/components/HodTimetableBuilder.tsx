import { useState } from 'react';
import type { DeptScheduleConfig, StaffProfile } from '../types';

interface Props {
  dept: string;
  canEdit: boolean;
  staff: StaffProfile[];
  deptConfig: DeptScheduleConfig;
  onAddStaff: (s: StaffProfile) => void;
  onUpdateDeptConfig: (cfg: DeptScheduleConfig) => void;
}

export function HodStaffCreator({
  dept, canEdit, staff, deptConfig, onAddStaff, onUpdateDeptConfig
}: Props) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [subjects, setSubjects] = useState('');
  const [labQ, setLabQ] = useState(true);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [staffMsg, setStaffMsg] = useState('');

  const [totalHours, setTotalHours] = useState(deptConfig.totalHours);
  const [breakAfter, setBreakAfter] = useState(deptConfig.breakAfterHour);
  const [breakLabel, setBreakLabel] = useState(deptConfig.breakLabel);
  const [timingsText, setTimingsText] = useState(deptConfig.hourTimings.join(', '));
  const [ordersText, setOrdersText] = useState(deptConfig.dayOrders.join(', '));
  const [cfgMsg, setCfgMsg] = useState('');

  const createStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !userId.trim() || !password.trim()) return;
    onAddStaff({
      id: `S-${Date.now()}`,
      code: code.trim().toUpperCase(),
      name: name.trim(),
      dept,
      designation: 'Asst. Prof',
      mobile: mobile.trim() || 'N/A',
      subjects: subjects.split(',').map((s) => s.trim()).filter(Boolean),
      labQualified: labQ,
      userId: userId.trim(),
      password: password.trim(),
      enabled: true
    });
    setCode(''); setName(''); setMobile(''); setSubjects(''); setUserId(''); setPassword('');
    setStaffMsg('Staff profile & login created!');
  };

  const saveHours = () => {
    const timings = timingsText.split(',').map((t) => t.trim()).filter(Boolean);
    const orders = ordersText.split(',').map((o) => o.trim().toUpperCase()).filter(Boolean);
    const hrs = Math.max(1, Number(totalHours));
    while (timings.length < hrs) timings.push(`Hour ${timings.length + 1}`);
    onUpdateDeptConfig({
      dept,
      totalHours: hrs,
      breakAfterHour: Number(breakAfter),
      breakLabel: breakLabel.trim() || 'BREAK',
      hourTimings: timings.slice(0, hrs),
      dayOrders: orders.length ? orders : ['A', 'B', 'C', 'D', 'E', 'F']
    });
    setCfgMsg('Common department hours & break saved for all classes!');
  };

  return (
    <div className="grid-2">
      <div className="glass-card">
        <h3>Create Staff Profile &amp; Login Credentials</h3>
        <p className="muted">Created staff appear in section timetable builders and can sign in via the common LESA login.</p>
        <form onSubmit={createStaff}>
          <div className="form-grid">
            <label className="field">Initials / Code<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. IRM" required /></label>
            <label className="field">Full Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prof. I. R. Maria" required /></label>
            <label className="field">Mobile Number<input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 98421 10001" required /></label>
            <label className="field">Subjects (comma)<input value={subjects} onChange={(e) => setSubjects(e.target.value)} placeholder="OR, WAD Lab" /></label>
            <label className="field">User ID<input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="irm" required /></label>
            <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
            <label className="field">Lab Qualified
              <select value={String(labQ)} onChange={(e) => setLabQ(e.target.value === 'true')}>
                <option value="true">Yes</option><option value="false">No</option>
              </select>
            </label>
          </div>
          <div className="row-flex">
            <button type="submit" className="btn" disabled={!canEdit}>Create Staff Profile</button>
            {staffMsg && <span className="badge badge-green">{staffMsg}</span>}
          </div>
        </form>
      </div>

      <div className="glass-card">
        <h3>Common Department Hours, Break &amp; Day Orders</h3>
        <p className="muted">Shared across all years &amp; sections in <strong>{dept}</strong> so every class follows the same bell schedule.</p>
        <div className="form-grid">
          <label className="field">Total Hours<input type="number" min={1} max={8} value={totalHours} onChange={(e) => setTotalHours(Number(e.target.value))} /></label>
          <label className="field">Break After Hour<input type="number" min={0} max={7} value={breakAfter} onChange={(e) => setBreakAfter(Number(e.target.value))} /></label>
          <label className="field">Break Label<input value={breakLabel} onChange={(e) => setBreakLabel(e.target.value)} /></label>
          <label className="field">Day Orders<input value={ordersText} onChange={(e) => setOrdersText(e.target.value)} /></label>
        </div>
        <label className="field">Hour Timings (comma-separated)
          <input value={timingsText} onChange={(e) => setTimingsText(e.target.value)} />
        </label>
        <div className="row-flex" style={{ marginTop: 10 }}>
          <button type="button" className="btn" disabled={!canEdit} onClick={saveHours}>Save Department Schedule</button>
          {cfgMsg && <span className="badge badge-green">{cfgMsg}</span>}
        </div>
      </div>

      <div className="glass-card" style={{ gridColumn: '1 / -1' }}>
        <h3>Department Staff Directory ({staff.length})</h3>
        <div className="tt-wrap">
          <table className="tt-table">
            <thead><tr><th>Code</th><th>Name</th><th>Mobile</th><th>Subjects</th><th>Lab</th><th>User ID</th></tr></thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.code}</strong></td>
                  <td>{s.name}</td>
                  <td>{s.mobile}</td>
                  <td>{s.subjects.join(', ')}</td>
                  <td>{s.labQualified ? 'Yes' : 'No'}</td>
                  <td><code>{s.userId}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
