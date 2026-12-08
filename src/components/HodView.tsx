import { useState, type CSSProperties } from 'react';
import { findAlternativeStaff, generateSubstitutionsForAbsence } from '../dayOrderEngine';
import type {
  AbsenceReason, ClassSection, DailyAbsenceRecord, DailySubstitution,
  DeptScheduleConfig, OrderSlotEntry, StaffProfile
} from '../types';
import { HodStaffCreator } from './HodTimetableBuilder';
import { Icon } from './Icon';
import { AvatarBadge, CountUp } from './MotionExtras';

export type HodTab = 'classes' | 'staff-create' | 'staff-cards' | 'analysis';

interface Props {
  subTab: HodTab;
  dept: string;
  canEdit: boolean;
  staff: StaffProfile[];
  classes: ClassSection[];
  deptConfig: DeptScheduleConfig;
  timetable: OrderSlotEntry[];
  absences: DailyAbsenceRecord[];
  substitutions: DailySubstitution[];
  activeDate: string;
  activeOrder: string;
  onDateChange: (d: string) => void;
  onOrderChange: (o: string) => void;
  onAddStaff: (s: StaffProfile) => void;
  onAddClass: (c: ClassSection) => void;
  onUpdateDeptConfig: (cfg: DeptScheduleConfig) => void;
  onUpsertSlot: (slot: OrderSlotEntry) => void;
  onApplyAbsenceAndSubs: (abs: DailyAbsenceRecord, subs: DailySubstitution[]) => void;
  onOverrideSub: (sub: DailySubstitution) => void;
}

const stagger = (i: number) => ({ '--i': Math.min(i, 12) } as CSSProperties);

export function HodView(props: Props) {
  const {
    subTab, dept, canEdit, staff, classes, deptConfig, timetable, absences, substitutions,
    activeDate, activeOrder, onDateChange, onOrderChange, onAddClass, onUpsertSlot,
    onApplyAbsenceAndSubs, onOverrideSub
  } = props;

  const [openedYear, setOpenedYear] = useState<string | null>(null);
  const [newYearName, setNewYearName] = useState('');
  const [newSecName, setNewSecName] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>("III B.Sc. CS 'B'");
  const [openStaffCardId, setOpenStaffCardId] = useState<string | null>(staff[0]?.id || null);

  const [edOrder, setEdOrder] = useState(deptConfig.dayOrders[0] || 'A');
  const [edHour, setEdHour] = useState(1);
  const [edSubject, setEdSubject] = useState('');
  const [edStaffId, setEdStaffId] = useState(staff[0]?.id || '');
  const [edType, setEdType] = useState<'theory' | 'lab'>('theory');

  const [inspectSlot, setInspectSlot] = useState<OrderSlotEntry | null>(null);
  const [reason, setReason] = useState<AbsenceReason>('leave');
  const [note, setNote] = useState('Personal Leave');
  const [durationMode, setDurationMode] = useState<'all' | 'custom'>('all');
  const [leaveHoursCount, setLeaveHoursCount] = useState<number>(1);

  const [analysisMode, setAnalysisMode] = useState<'date' | 'order'>('date');
  const [analysisDate, setAnalysisDate] = useState(activeDate);
  const [analysisOrder, setAnalysisOrder] = useState(activeOrder);

  const staffMap = new Map(staff.map((s) => [s.id, s]));
  const years = [...new Set(classes.map((c) => c.year))];
  const yearClasses = openedYear ? classes.filter((c) => c.year === openedYear) : [];

  const subCountOf = (staffId: string) => substitutions.filter((s) => s.substituteStaffId === staffId).length;
  const getAbsenceFor = (staffId: string, hour?: number) =>
    absences.find((a) =>
      a.date === activeDate && a.dayOrder === activeOrder && a.staffId === staffId &&
      (hour === undefined || a.hours === 'all' || a.hours.includes(hour))
    );
  const getSubFor = (classId: string, hour: number) =>
    substitutions.find((s) => s.date === activeDate && s.dayOrder === activeOrder && s.classId === classId && s.hour === hour);

  const handleMarkAbsent = (slot: OrderSlotEntry) => {
    let hours: 'all' | number[] = 'all';
    if (durationMode === 'custom') {
      const cnt = Math.max(1, Math.min(deptConfig.totalHours, Number(leaveHoursCount) || 1));
      hours = Array.from({ length: cnt }, (_, i) => Math.min(deptConfig.totalHours, slot.hour + i));
    }
    const abs: DailyAbsenceRecord = {
      id: `ABS-${Date.now()}`, date: activeDate, dayOrder: activeOrder,
      staffId: slot.staffId, reason, note: note.trim() || (reason === 'leave' ? 'Leave' : 'Meeting / Event'), hours
    };
    const newSubs = generateSubstitutionsForAbsence({
      absence: abs, reason, staff, timetable,
      absences: [...absences, abs], existingSubs: substitutions
    });
    onApplyAbsenceAndSubs(abs, newSubs);
  };

  const candidates = inspectSlot ? findAlternativeStaff({
    slot: inspectSlot, date: activeDate, staff, timetable, absences, substitutions
  }) : [];

  return (
    <div>
      {subTab === 'classes' && !openedYear && (
        <div className="glass-card">
          <div className="row-flex row-between mb-2">
            <div>
              <p className="eyebrow">Academic Structure</p>
              <h2>Select or Create Year Card ({dept})</h2>
              <p className="muted">Click any Year card to open its section-wise class timetables.</p>
            </div>
            <form className="row-flex" onSubmit={(e) => {
              e.preventDefault();
              if (!newYearName.trim()) return;
              const yr = newYearName.trim();
              const id = `${yr.replace(' Year', '')} B.Sc. ${dept === 'Computer Science' ? 'CS' : dept} 'A'`;
              onAddClass({ id, dept, year: yr, section: 'A' });
              setNewYearName('');
            }}>
              <input className="w-175" value={newYearName} onChange={(e) => setNewYearName(e.target.value)} placeholder="New Year (e.g. IV Year)" required />
              <button type="submit" className="btn btn-sm" disabled={!canEdit}><Icon name="plus" size={15} /> Create Year Card</button>
            </form>
          </div>

          <div className="grid-3">
            {years.map((yr, idx) => (
              <div key={yr} className="year-card clickable" style={stagger(idx)} onClick={() => {
                setOpenedYear(yr);
                const first = classes.find((c) => c.year === yr);
                if (first) setSelectedClass(first.id);
              }}>
                <div className="row-flex row-between">
                  <h3>{yr}</h3>
                  <Icon name="chevron-right" size={18} />
                </div>
                <p className="muted tabular-nums">{classes.filter((c) => c.year === yr).length} Section(s) • Click to open</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'classes' && openedYear && (
        <div className="glass-card">
          <div className="row-flex row-between mb-2">
            <div className="row-flex">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenedYear(null)}>← Back to Year Cards</button>
              <h2>{openedYear} — Section Cards</h2>
            </div>
            <div className="row-flex">
              <input className="w-130" value={newSecName} onChange={(e) => setNewSecName(e.target.value)} placeholder="Section (e.g. C)" />
              <button type="button" className="btn btn-sm" disabled={!canEdit || !newSecName.trim()} onClick={() => {
                const sec = newSecName.trim().toUpperCase();
                const id = `${openedYear.replace(' Year', '')} B.Sc. ${dept === 'Computer Science' ? 'CS' : dept} '${sec}'`;
                onAddClass({ id, dept, year: openedYear, section: sec });
                setSelectedClass(id); setNewSecName('');
              }}><Icon name="plus" size={15} /> Create Section</button>
            </div>
          </div>

          <div className="row-flex mb-2">
            {yearClasses.map((c) => (
              <button key={c.id} type="button" className={`pill-btn ${selectedClass === c.id ? 'active' : ''}`} onClick={() => setSelectedClass(c.id)}>
                {c.id}
              </button>
            ))}
          </div>

          <div className="sub-section">
            <h4>Timetable Builder — {selectedClass} (Common {dept} Schedule: {deptConfig.totalHours} hrs, Break after H{deptConfig.breakAfterHour})</h4>
            <form className="form-grid" onSubmit={(e) => {
              e.preventDefault();
              if (!selectedClass || !edSubject.trim() || !edStaffId) return;
              onUpsertSlot({ classId: selectedClass, dayOrder: edOrder, hour: edHour, subject: edSubject.trim(), staffId: edStaffId, type: edType });
              setEdSubject('');
            }}>
              <label className="field">Day Order
                <select value={edOrder} onChange={(e) => setEdOrder(e.target.value)}>
                  {deptConfig.dayOrders.map((o) => <option key={o} value={o}>Order {o}</option>)}
                </select>
              </label>
              <label className="field">Hour
                <select value={edHour} onChange={(e) => setEdHour(Number(e.target.value))}>
                  {Array.from({ length: deptConfig.totalHours }, (_, i) => <option key={i + 1} value={i + 1}>Hour {i + 1}</option>)}
                </select>
              </label>
              <label className="field">Subject
                <input value={edSubject} onChange={(e) => setEdSubject(e.target.value)} placeholder="e.g. OR / CN / OS" />
              </label>
              <label className="field">Staff Profile
                <select value={edStaffId} onChange={(e) => setEdStaffId(e.target.value)}>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                </select>
              </label>
              <label className="field">Type
                <select value={edType} onChange={(e) => setEdType(e.target.value as 'theory' | 'lab')}>
                  <option value="theory">Theory</option><option value="lab">Lab</option>
                </select>
              </label>
              <div className="field field-end">
                <button type="submit" className="btn" disabled={!canEdit}><Icon name="check-circle" size={16} /> Save Hour Slot</button>
              </div>
            </form>
          </div>

          <div className="tt-wrap">
            <table className="tt-table">
              <thead>
                <tr>
                  <th>DAY</th>
                  {deptConfig.hourTimings.map((tm, idx) => (
                    <FragmentHeader key={idx + 1} hr={idx + 1} tm={tm} showBreak={idx + 1 === deptConfig.breakAfterHour} breakLabel={deptConfig.breakLabel} />
                  ))}
                </tr>
              </thead>
              <tbody>
                {deptConfig.dayOrders.map((ord) => (
                  <tr key={ord} className={ord === activeOrder ? 'row-active-order' : ''}>
                    <td><strong>{ord}</strong></td>
                    {deptConfig.hourTimings.map((_, idx) => {
                      const hr = idx + 1;
                      const slot = timetable.find((t) => t.classId === selectedClass && t.dayOrder === ord && t.hour === hr);
                      const sub = ord === activeOrder ? getSubFor(selectedClass, hr) : undefined;
                      const abs = ord === activeOrder && slot ? getAbsenceFor(slot.staffId, hr) : undefined;
                      const cellCls = sub ? (sub.combineWithClassId ? 'cell-combine' : 'cell-sub') : abs ? (abs.reason === 'leave' ? 'cell-leave' : 'cell-meeting') : '';
                      return (
                        <FragmentCell key={hr} showBreak={hr === deptConfig.breakAfterHour && ord === deptConfig.dayOrders[0]} skipBreak={hr === deptConfig.breakAfterHour && ord !== deptConfig.dayOrders[0]} rowSpan={deptConfig.dayOrders.length} breakLabel={deptConfig.breakLabel} cellCls={cellCls}>
                          {slot ? (
                            <div>
                              <div>{slot.type === 'lab' && <Icon name="flask" size={14} />} <strong>{slot.subject}</strong> / {staffMap.get(slot.staffId)?.code}</div>
                              {sub && (
                                <div className="badge badge-green mt-1">
                                  <Icon name="swap" size={13} />
                                  {sub.substituteStaffId ? `Sub: ${staffMap.get(sub.substituteStaffId)?.code}` : `Combine: ${sub.combineWithClassId}`}
                                </div>
                              )}
                            </div>
                          ) : '—'}
                        </FragmentCell>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'staff-create' && <HodStaffCreator {...props} />}

      {subTab === 'staff-cards' && (
        <div>
          <div className="glass-card">
            <div className="row-flex row-between mb-2">
              <div>
                <p className="eyebrow">Emergency Leave &amp; Allocation</p>
                <h2>Staff Timetable Cards</h2>
                <p className="muted">Select a staff card to view their timetable and assign Alternative Staff for leave/meeting.</p>
              </div>
              <div className="row-flex">
                <label className="field">Date (1-day scope)
                  <input type="date" value={activeDate} onChange={(e) => onDateChange(e.target.value)} />
                </label>
                <label className="field">Today’s Order
                  <select value={activeOrder} onChange={(e) => onOrderChange(e.target.value)}>
                    {deptConfig.dayOrders.map((o) => <option key={o} value={o}>Order {o}</option>)}
                  </select>
                </label>
              </div>
            </div>
            <div className="grid-3">
              {staff.map((s, idx) => {
                const abs = getAbsenceFor(s.id);
                const statusCls = abs ? (abs.reason === 'leave' ? 'status-leave' : 'status-meeting') : 'status-present';
                return (
                  <div key={s.id} style={stagger(idx)} className={`staff-card clickable ${statusCls} ${openStaffCardId === s.id ? 'selected' : ''}`} onClick={() => { setOpenStaffCardId(s.id); setInspectSlot(null); }}>
                    <div className="row-flex row-between">
                      <div className="row-flex">
                        <AvatarBadge name={s.name} />
                        <strong>{s.name} ({s.code})</strong>
                      </div>
                      <span className={`badge ${abs ? (abs.reason === 'leave' ? 'badge-red' : 'badge-yellow') : 'badge-green'}`}>
                        <Icon name={abs ? (abs.reason === 'leave' ? 'user-x' : 'clock') : 'check-circle'} size={13} />
                        {abs ? (abs.reason === 'leave' ? 'Leave' : 'Meeting') : 'Present'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {openStaffCardId && staffMap.get(openStaffCardId) && (() => {
            const s = staffMap.get(openStaffCardId)!;
            return (
              <div className="glass-card">
                <div className="row-flex row-between">
                  <h3>Timetable Template — {s.name} ({s.code})</h3>
                  <span className="badge badge-blue tabular-nums"><Icon name="swap" size={14} /> Alternated: {subCountOf(s.id)} times</span>
                </div>
                <div className="tt-wrap">
                  <table className="tt-table">
                    <thead>
                      <tr>
                        <th>DAY</th>
                        {deptConfig.hourTimings.map((tm, idx) => (
                          <FragmentHeader key={idx + 1} hr={idx + 1} tm={tm} showBreak={idx + 1 === deptConfig.breakAfterHour} breakLabel={deptConfig.breakLabel} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {deptConfig.dayOrders.map((ord) => (
                        <tr key={ord} className={ord === activeOrder ? 'row-active-order' : ''}>
                          <td><strong>{ord}</strong></td>
                          {deptConfig.hourTimings.map((_, idx) => {
                            const hr = idx + 1;
                            const slot = timetable.find((t) => t.staffId === s.id && t.dayOrder === ord && t.hour === hr);
                            const sub = ord === activeOrder && slot ? getSubFor(slot.classId, hr) : undefined;
                            const abs = ord === activeOrder ? getAbsenceFor(s.id, hr) : undefined;
                            const cellCls = sub ? 'cell-sub' : abs ? (abs.reason === 'leave' ? 'cell-leave' : 'cell-meeting') : '';
                            return (
                              <FragmentCell key={hr} showBreak={hr === deptConfig.breakAfterHour && ord === deptConfig.dayOrders[0]} skipBreak={hr === deptConfig.breakAfterHour && ord !== deptConfig.dayOrders[0]} rowSpan={deptConfig.dayOrders.length} breakLabel={deptConfig.breakLabel} cellCls={cellCls}>
                                {slot ? (
                                  <div>
                                    <strong>{slot.subject}</strong>
                                    <div className="muted">{slot.classId}</div>
                                    {sub && (
                                      <div className="badge badge-green mt-1">
                                        {sub.substituteStaffId ? `Alt: ${staffMap.get(sub.substituteStaffId)?.code}` : `Combine: ${sub.combineWithClassId}`}
                                      </div>
                                    )}
                                    {ord === activeOrder && (
                                      <div className="mt-1">
                                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInspectSlot(slot)}>
                                          <Icon name="swap" size={14} /> Alternative Staff
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : 'Free'}
                              </FragmentCell>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {inspectSlot && (
            <div className="glass-card mt-2">
              <div className="row-flex row-between">
                <h3>Alternative Staff Selection — {staffMap.get(inspectSlot.staffId)?.name} | {inspectSlot.classId} (Order {inspectSlot.dayOrder} H{inspectSlot.hour})</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInspectSlot(null)}>Close</button>
              </div>
              <div className="form-grid">
                <label className="field">Absence Reason
                  <select value={reason} onChange={(e) => {
                    const r = e.target.value as AbsenceReason;
                    setReason(r);
                    setDurationMode(r === 'meeting' ? 'custom' : 'all');
                    setNote(r === 'leave' ? 'Personal Leave' : 'Dept / IQAC Meeting');
                  }}>
                    <option value="leave">Leave (Red)</option>
                    <option value="meeting">Meeting / Event / Organization (Yellow)</option>
                  </select>
                </label>
                <label className="field">Duration
                  <select value={durationMode} onChange={(e) => setDurationMode(e.target.value as 'all' | 'custom')}>
                    <option value="all">Whole Day</option>
                    <option value="custom">Other — Specify No. of Classes</option>
                  </select>
                </label>
                {durationMode === 'custom' && (
                  <label className="field">No. of classes / hours
                    <input type="number" min={1} max={deptConfig.totalHours} value={leaveHoursCount} onChange={(e) => setLeaveHoursCount(Number(e.target.value))} />
                  </label>
                )}
                <label className="field">Reason Note
                  <input value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <div className="field field-end">
                  <button type="button" className={`btn ${reason === 'leave' ? 'btn-danger' : 'btn-warn'}`} onClick={() => handleMarkAbsent(inspectSlot)}>
                    <Icon name="bolt" size={16} /> Auto-Assign Substitute ({activeDate})
                  </button>
                </div>
              </div>

              <h4>Ranked Alternatives (Past Alternated Count Shown)</h4>
              <div className="grid-2">
                {candidates.map((c, idx) => (
                  <div key={idx} className="staff-card" style={stagger(idx)}>
                    <div className="row-flex row-between">
                      <div className="row-flex">
                        {c.staff && <AvatarBadge name={c.staff.name} />}
                        <strong>{c.staff ? `${c.staff.name} (${c.staff.code})` : (c.combineWithClassId ? `Combine w/ ${c.combineWithClassId}` : 'Unresolved')}</strong>
                      </div>
                      <div className="row-flex">
                        {c.staff && <span className="badge badge-blue tabular-nums">Alternated: {subCountOf(c.staff.id)} times</span>}
                        <span className={`badge ${c.tier === 'same-subject' ? 'badge-green' : c.tier === 'combine-class' ? 'badge-blue' : 'badge-yellow'}`}>{c.tier}</span>
                      </div>
                    </div>
                    <p className="muted">{c.explanation}</p>
                    {(c.staff || c.combineWithClassId) && (
                      <button type="button" className="btn btn-sm" onClick={() => onOverrideSub({
                        id: `SUB-${Date.now()}`, date: activeDate, dayOrder: activeOrder,
                        classId: inspectSlot.classId, hour: inspectSlot.hour, subject: inspectSlot.subject,
                        absentStaffId: inspectSlot.staffId, reason,
                        substituteStaffId: c.tier === 'combine-class' ? null : c.staff?.id || null,
                        combineWithClassId: c.combineWithClassId, explanation: c.explanation, priorityTier: c.tier
                      })}><Icon name="check-circle" size={14} /> Assign for {activeDate} Only</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'analysis' && (() => {
        const filteredAbs = absences.filter((a) => analysisMode === 'date' ? a.date === analysisDate : a.dayOrder === analysisOrder);
        const filteredSubs = substitutions.filter((s) => analysisMode === 'date' ? s.date === analysisDate : s.dayOrder === analysisOrder);
        return (
          <div className="glass-card">
            <div className="row-flex row-between mb-2">
              <div>
                <p className="eyebrow">Department Analytics</p>
                <h2>HOD Staff Analysis</h2>
                <p className="muted">Inspect leave &amp; substitution records Day-Wise (Date) or Day-Order-Wise (A–F).</p>
              </div>
              <div className="row-flex">
                <button type="button" className={`pill-btn ${analysisMode === 'date' ? 'active' : ''}`} onClick={() => setAnalysisMode('date')}>Day-Wise (Date)</button>
                <button type="button" className={`pill-btn ${analysisMode === 'order' ? 'active' : ''}`} onClick={() => setAnalysisMode('order')}>Day-Order-Wise</button>
                {analysisMode === 'date'
                  ? <input type="date" value={analysisDate} onChange={(e) => setAnalysisDate(e.target.value)} />
                  : <select value={analysisOrder} onChange={(e) => setAnalysisOrder(e.target.value)}>{deptConfig.dayOrders.map((o) => <option key={o} value={o}>Order {o}</option>)}</select>
                }
              </div>
            </div>

            <div className="grid-3 mb-2">
              <div className="staff-card status-leave" style={stagger(0)}><div className="muted"><Icon name="user-x" size={15} /> Absences ({analysisMode === 'date' ? analysisDate : `Order ${analysisOrder}`})</div><h2><CountUp value={filteredAbs.length} /></h2></div>
              <div className="staff-card status-present" style={stagger(1)}><div className="muted"><Icon name="swap" size={15} /> Substitutions Assigned</div><h2><CountUp value={filteredSubs.length} /></h2></div>
              <div className="staff-card" style={stagger(2)}><div className="muted"><Icon name="users" size={15} /> Total Staff in {dept}</div><h2><CountUp value={staff.length} /></h2></div>
            </div>

            <div className="tt-wrap">
              <table className="tt-table">
                <thead><tr><th>Staff</th><th>Filtered Absences</th><th>Total Alternated</th><th>Leave &amp; Representative Details</th></tr></thead>
                <tbody>
                  {staff.map((s) => {
                    const myAbs = filteredAbs.filter((a) => a.staffId === s.id);
                    const myReps = filteredSubs.filter((sub) => sub.absentStaffId === s.id);
                    return (
                      <tr key={s.id}>
                        <td><strong>{s.name}</strong> ({s.code})</td>
                        <td className="tabular-nums">{myAbs.length}</td>
                        <td className="tabular-nums"><strong>{subCountOf(s.id)}</strong></td>
                        <td className="text-left">
                          {myAbs.length === 0 ? 'Present' : myAbs.map((a) => (
                            <div key={a.id}>
                              <span className={`badge ${a.reason === 'leave' ? 'badge-red' : 'badge-yellow'}`}>{a.date} / Order {a.dayOrder} ({a.reason})</span>{' '}
                              {myReps.filter((r) => r.date === a.date).map((r) => `H${r.hour} -> ${r.substituteStaffId ? staffMap.get(r.substituteStaffId)?.code : r.combineWithClassId}`).join(', ')}
                            </div>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function FragmentHeader({ hr, tm, showBreak, breakLabel }: { hr: number; tm: string; showBreak: boolean; breakLabel: string }) {
  return (<><th>HOUR {hr}<br /><small>{tm}</small></th>{showBreak && <th className="tt-break">{breakLabel}</th>}</>);
}

function FragmentCell({ showBreak, skipBreak, rowSpan, breakLabel, cellCls, children }: {
  showBreak: boolean; skipBreak: boolean; rowSpan: number; breakLabel: string; cellCls: string; children: React.ReactNode;
}) {
  return (<><td className={cellCls}>{children}</td>{showBreak && !skipBreak && <td className="tt-break" rowSpan={rowSpan}>{breakLabel}</td>}</>);
}
