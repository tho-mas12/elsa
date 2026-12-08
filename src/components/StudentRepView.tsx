import type {
  DailySubstitution, DeptScheduleConfig,
  OrderSlotEntry, StaffProfile, StudentRepAccount
} from '../types';

interface Props {
  rep: StudentRepAccount;
  staff: StaffProfile[];
  deptConfigs: DeptScheduleConfig[];
  timetable: OrderSlotEntry[];
  substitutions: DailySubstitution[];
  activeDate: string;
  activeOrder: string;
  onDateChange: (d: string) => void;
  onOrderChange: (o: string) => void;
}

export function StudentRepView({
  rep, staff, deptConfigs, timetable, substitutions,
  activeDate, activeOrder, onDateChange, onOrderChange
}: Props) {
  const cfg = deptConfigs[0];
  const staffMap = new Map(staff.map((s) => [s.id, s]));
  const todaySubs = substitutions.filter(
    (s) => s.date === activeDate && s.dayOrder === activeOrder && s.classId === rep.classId
  );

  return (
    <div>
      <div className="glass-card">
        <div className="row-flex" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0 }}>Student Representative Portal — {rep.classId}</h2>
            <p className="muted">Rep: {rep.name} | Mobile: {rep.mobile}</p>
          </div>
          <div className="row-flex">
            <label className="field">Date
              <input type="date" value={activeDate} onChange={(e) => onDateChange(e.target.value)} />
            </label>
            <label className="field">Day Order
              <select value={activeOrder} onChange={(e) => onOrderChange(e.target.value)}>
                {cfg.dayOrders.map((o) => <option key={o} value={o}>Order {o}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      {todaySubs.length > 0 && (
        <div className="glass-card">
          <h3>Today’s Substitute &amp; Faculty Contact Updates ({activeDate} — Order {activeOrder})</h3>
          <div className="grid-2">
            {todaySubs.map((sub) => {
              const subStaff = sub.substituteStaffId ? staffMap.get(sub.substituteStaffId) : null;
              const absStaff = staffMap.get(sub.absentStaffId);
              return (
                <div key={sub.id} className="staff-card status-present">
                  <div className="row-flex" style={{ justifyContent: 'space-between' }}>
                    <strong>Hour {sub.hour} — {sub.subject}</strong>
                    <span className={`badge ${sub.reason === 'leave' ? 'badge-red' : 'badge-yellow'}`}>
                      {absStaff?.code} on {sub.reason}
                    </span>
                  </div>
                  {subStaff ? (
                    <div style={{ marginTop: 6, fontSize: '0.88rem' }}>
                      <div>Substitute: <strong>{subStaff.name} ({subStaff.code})</strong></div>
                      <div>Contact: <strong>{subStaff.mobile}</strong></div>
                    </div>
                  ) : (
                    <div style={{ marginTop: 6, fontSize: '0.88rem' }}>
                      Combined Class: <strong>Join {sub.combineWithClassId}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="glass-card">
        <h3>Class Timetable — {rep.classId}</h3>
        <div className="tt-wrap">
          <table className="tt-table">
            <thead>
              <tr>
                <th>DAY</th>
                {cfg.hourTimings.map((tm, idx) => (
                  <>
                    <th key={idx}>HOUR {idx + 1}<br /><small>{tm}</small></th>
                    {idx + 1 === cfg.breakAfterHour && <th className="tt-break">{cfg.breakLabel}</th>}
                  </>
                ))}
              </tr>
            </thead>
            <tbody>
              {cfg.dayOrders.map((ord) => (
                <tr key={ord} style={ord === activeOrder ? { outline: '2px solid #0284c7' } : undefined}>
                  <td><strong>{ord}</strong></td>
                  {cfg.hourTimings.map((_, idx) => {
                    const hr = idx + 1;
                    const slot = timetable.find((t) => t.classId === rep.classId && t.dayOrder === ord && t.hour === hr);
                    const sub = ord === activeOrder ? todaySubs.find((s) => s.hour === hr) : undefined;
                    const regStaff = slot ? staffMap.get(slot.staffId) : null;
                    const subStaff = sub?.substituteStaffId ? staffMap.get(sub.substituteStaffId) : null;
                    return (
                      <>
                        <td key={hr} className={sub ? (sub.combineWithClassId ? 'cell-combine' : 'cell-sub') : ''}>
                          {slot ? (
                            <div>
                              <strong>{slot.subject}</strong> / {regStaff?.code}
                              {sub && (
                                <div className="badge badge-green" style={{ marginTop: 4 }}>
                                  {subStaff ? `Alt: ${subStaff.name} (${subStaff.mobile})` : `Combine: ${sub.combineWithClassId}`}
                                </div>
                              )}
                            </div>
                          ) : '—'}
                        </td>
                        {hr === cfg.breakAfterHour && ord === cfg.dayOrders[0] && (
                          <td className="tt-break" rowSpan={cfg.dayOrders.length}>{cfg.breakLabel}</td>
                        )}
                      </>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
