import { useState } from 'react';
import type { HodAccount, StaffProfile, StudentRepAccount } from '../types';

interface Props {
  hods: HodAccount[];
  staff: StaffProfile[];
  reps: StudentRepAccount[];
  onAddHod: (hod: HodAccount) => void;
  onToggleHod: (id: string, field: 'enabled' | 'canEditTimetable') => void;
  onToggleStaffAccess: (id: string) => void;
  onToggleRepAccess: (id: string) => void;
}

export function AdminView({ hods, staff, reps, onAddHod, onToggleHod, onToggleStaffAccess, onToggleRepAccess }: Props) {
  const [name, setName] = useState('');
  const [dept, setDept] = useState('Computer Science');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !userId.trim() || !password.trim()) {
      setMsg('Please fill Name, User ID, and Password.');
      return;
    }
    onAddHod({
      id: `HOD-${Date.now()}`,
      name: name.trim(),
      dept: dept.trim(),
      userId: userId.trim(),
      password: password.trim(),
      enabled: true,
      canEditTimetable: true
    });
    setName(''); setUserId(''); setPassword('');
    setMsg(`Created HOD login for ${name.trim()} (${dept}).`);
  };

  return (
    <div>
      <div className="glass-card">
        <h2>College Admin — Create Department HOD Login</h2>
        <p className="muted">Provision Department HOD credentials and manage access control across all users.</p>
        <form onSubmit={handleCreate}>
          <div className="form-grid">
            <label className="field">HOD Name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. K. Priya" />
            </label>
            <label className="field">Department
              <input value={dept} onChange={(e) => setDept(e.target.value)} placeholder="Computer Science" />
            </label>
            <label className="field">User ID
              <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="hod_maths" />
            </label>
            <label className="field">Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
            </label>
          </div>
          <div className="row-flex">
            <button type="submit" className="btn">Create HOD Account</button>
            {msg && <span className="badge badge-green">{msg}</span>}
          </div>
        </form>
      </div>

      <div className="glass-card">
        <h2>Access Control — Department HODs</h2>
        <div className="tt-wrap">
          <table className="tt-table">
            <thead>
              <tr><th>HOD Name</th><th>Department</th><th>User ID</th><th>Login Access</th><th>Timetable Edit</th></tr>
            </thead>
            <tbody>
              {hods.map((h) => (
                <tr key={h.id}>
                  <td><strong>{h.name}</strong></td>
                  <td>{h.dept}</td>
                  <td><code>{h.userId}</code></td>
                  <td>
                    <button type="button" className={`btn btn-sm ${h.enabled ? '' : 'btn-danger'}`} onClick={() => onToggleHod(h.id, 'enabled')}>
                      {h.enabled ? '✓ Active' : '✕ Disabled'}
                    </button>
                  </td>
                  <td>
                    <button type="button" className={`btn btn-sm ${h.canEditTimetable ? '' : 'btn-ghost'}`} onClick={() => onToggleHod(h.id, 'canEditTimetable')}>
                      {h.canEditTimetable ? '✓ Allowed' : 'Locked'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 16 }}>
        <div className="glass-card">
          <h2>Access Control — Staff Members</h2>
          <div className="tt-wrap">
            <table className="tt-table">
              <thead><tr><th>Code</th><th>Name</th><th>User ID</th><th>Access</th></tr></thead>
              <tbody>
                {staff.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.code}</strong></td>
                    <td>{s.name}</td>
                    <td><code>{s.userId}</code></td>
                    <td>
                      <button type="button" className={`btn btn-sm ${s.enabled ? '' : 'btn-danger'}`} onClick={() => onToggleStaffAccess(s.id)}>
                        {s.enabled ? '✓ Enabled' : '✕ Revoked'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-card">
          <h2>Access Control — Student Representatives</h2>
          <div className="tt-wrap">
            <table className="tt-table">
              <thead><tr><th>Name</th><th>Class</th><th>User ID</th><th>Access</th></tr></thead>
              <tbody>
                {reps.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong></td>
                    <td>{r.classId}</td>
                    <td><code>{r.userId}</code></td>
                    <td>
                      <button type="button" className={`btn btn-sm ${r.enabled ? '' : 'btn-danger'}`} onClick={() => onToggleRepAccess(r.id)}>
                        {r.enabled ? '✓ Enabled' : '✕ Revoked'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
