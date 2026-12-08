/**
 * Secondary UI panels: Fairness, Data/Timetable/Dept-Hours, Staff Portal, Impact & Security.
 * Uses safe DOM creation (textContent only, never innerHTML).
 */
import { fairnessSpread, simulateMonth, verifyPlan } from './engine.js';
import { parseCsv, sanitizeCsvCell, validateFaculty, validateTimetable } from './validate.js';

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, String(v));
  }
  for (const ch of [].concat(children)) {
    if (ch === null || ch === undefined) continue;
    node.appendChild(typeof ch === 'string' || typeof ch === 'number' ? document.createTextNode(String(ch)) : ch);
  }
  return node;
}

export function renderFairnessPanel(state) {
  const monthKey = state.date.slice(0, 7);
  const faculty = state.data.faculty;
  const counts = faculty.map((f) => ({
    faculty: f,
    count: state.ledger.filter((l) => l.substituteId === f.id && l.date.startsWith(monthKey)).length
  }));
  const maxC = Math.max(1, ...counts.map((c) => c.count));
  const spread = fairnessSpread(state.ledger, faculty.map((f) => f.id), monthKey);

  document.getElementById('fairness-summary').textContent = `Month ${monthKey} — ${state.ledger.filter((l) => l.date.startsWith(monthKey)).length} recorded substitutions.`;
  document.getElementById('spread-badge').textContent = `Spread: ${spread}`;

  const wrap = document.getElementById('fairness-bars');
  wrap.replaceChildren(...counts.map(({ faculty: f, count }) => {
    const fill = el('div', { class: 'bar-fill', style: `width:${Math.round((count / maxC) * 100)}%` });
    return el('div', { class: 'bar-row' }, [
      el('span', {}, `${f.name} (${f.dept})`),
      el('div', { class: 'bar-track' }, [fill]),
      el('strong', {}, String(count))
    ]);
  }));
}

export function renderDataPanel(state, actions) {
  const { role, deptScope, staffId, config, data } = state;
  const canEditDept = role === 'admin' || (role === 'hod' && config.deptSettings?.[deptScope]?.hodEditEnabled !== false);

  // 1) Staff Self-Service Portal
  const staffCard = document.getElementById('staff-portal-card');
  const me = data.faculty.find((f) => f.id === staffId) || data.faculty[0];
  const myDuties = state.ledger.filter((l) => l.substituteId === me.id);
  const mySchedule = data.timetable.filter((t) => t.facultyId === me.id);
  const leaveBtn = el('button', {
    type: 'button',
    class: 'btn btn-accent btn-sm',
    onClick: () => actions.submitLeaveRequest(me.id)
  }, '🚨 Submit Emergency / Planned Leave for Selected Date');

  staffCard.replaceChildren(
    el('h2', {}, `Staff Portal — ${me.name} (${me.dept})`),
    el('p', { class: 'muted' }, `${me.designation || 'Faculty'} | Lab Qualified: ${me.labQualified ? 'Yes' : 'No'} | Subjects: ${me.subjects.join(', ')}`),
    el('p', { class: 'muted' }, `Weekly classes: ${mySchedule.length} | Assigned cover duties in ledger: ${myDuties.length}`),
    el('div', { class: 'action-bar' }, [leaveBtn])
  );

  // 2) Class selector + Timetable Grid
  const classSel = document.getElementById('tt-class-select');
  const classes = role === 'hod' ? data.classes.filter((c) => c.dept === deptScope) : data.classes;
  const activeClass = classes.some((c) => c.id === state.selectedClass) ? state.selectedClass : (classes[0]?.id || '');
  state.selectedClass = activeClass;
  classSel.replaceChildren(...classes.map((c) => el('option', { value: c.id }, `${c.id} (Year ${c.year})`)));
  classSel.value = activeClass;
  classSel.onchange = () => { state.selectedClass = classSel.value; renderDataPanel(state, actions); };

  const clsObj = data.classes.find((c) => c.id === activeClass);
  const deptKey = clsObj?.dept || deptScope;
  const deptCfg = config.deptSettings?.[deptKey] || { periodsPerDay: config.periodsPerDay, timings: [] };

  const tbl = el('table', { class: 'plan-table' });
  const headRow = el('tr', {}, [
    el('th', { scope: 'col' }, 'Day'),
    ...Array.from({ length: deptCfg.periodsPerDay }, (_, i) => el('th', { scope: 'col' }, `P${i + 1} (${deptCfg.timings[i] || ''})`))
  ]);
  const facMap = new Map(data.faculty.map((f) => [f.id, f]));
  const bodyRows = config.days.map((day) => el('tr', {}, [
    el('th', { scope: 'row' }, day),
    ...Array.from({ length: deptCfg.periodsPerDay }, (_, i) => {
      const entry = data.timetable.find((t) => t.classId === activeClass && t.day === day && t.period === i + 1);
      return el('td', {}, entry ? `${entry.subject} (${facMap.get(entry.facultyId)?.name || entry.facultyId})` : '—');
    })
  ]));
  tbl.append(el('thead', {}, [headRow]), el('tbody', {}, bodyRows));
  document.getElementById('timetable-grid-wrap').replaceChildren(tbl);

  // 3) HOD / Admin Timetable Slot Editor
  const ttEd = document.getElementById('hod-tt-editor');
  if (!canEditDept) {
    ttEd.replaceChildren(el('p', { class: 'msg-info' }, 'Switch to Admin or enabled Department HOD to edit timetable slots.'));
  } else {
    const dayIn = el('select', { id: 'ed-day' }, config.days.map((d) => el('option', { value: d }, d)));
    const perIn = el('select', { id: 'ed-per' }, Array.from({ length: deptCfg.periodsPerDay }, (_, i) => el('option', { value: i + 1 }, `P${i + 1}`)));
    const facIn = el('select', { id: 'ed-fac' }, data.faculty.map((f) => el('option', { value: f.id }, `${f.name} (${f.dept})`)));
    const subIn = el('input', { id: 'ed-sub', placeholder: 'Subject (e.g. DBMS)' });
    const typeIn = el('select', { id: 'ed-type' }, [el('option', { value: 'theory' }, 'theory'), el('option', { value: 'lab' }, 'lab')]);
    const saveBtn = el('button', {
      type: 'button', class: 'btn btn-primary btn-sm',
      onClick: () => actions.upsertTimetableSlot({
        day: dayIn.value, period: Number(perIn.value), facultyId: facIn.value,
        classId: activeClass, subject: subIn.value.trim(), type: typeIn.value
      })
    }, 'Save Slot');
    ttEd.replaceChildren(
      el('h3', {}, `Edit Slot for ${activeClass}`),
      el('div', { class: 'action-bar' }, [dayIn, perIn, facIn, subIn, typeIn, saveBtn])
    );
  }

  // 4) Department Hours & Config Editor
  const hrsWrap = document.getElementById('dept-hours-editor');
  const timingInput = el('textarea', { rows: 2, id: 'dept-timings-input' }, (deptCfg.timings || []).join(', '));
  const saveHrsBtn = el('button', {
    type: 'button', class: 'btn btn-secondary btn-sm',
    onClick: () => actions.updateDeptTimings(deptKey, timingInput.value)
  }, `Save ${deptKey} Period Timings`);

  const hodToggle = role === 'admin' ? el('label', { class: 'period-chip' }, [
    el('input', {
      type: 'checkbox',
      ...(deptCfg.hodEditEnabled !== false ? { checked: 'checked' } : {}),
      onChange: (e) => actions.toggleHodAccess(deptKey, e.target.checked)
    }),
    `Allow ${deptKey} HOD to edit timetable`
  ]) : null;

  hrsWrap.replaceChildren(
    el('p', { class: 'muted' }, `Editing timings for ${deptKey} Department (comma-separated, one per period):`),
    timingInput,
    el('div', { class: 'action-bar' }, [saveHrsBtn, hodToggle].filter(Boolean))
  );

  // Config weights & cap
  const capIn = el('input', { type: 'number', min: 1, max: 7, value: config.dailyCap });
  const instIn = el('input', { type: 'text', value: config.institution });
  const saveCfgBtn = el('button', {
    type: 'button', class: 'btn btn-primary btn-sm',
    onClick: () => actions.updateConfig({ dailyCap: Number(capIn.value), institution: instIn.value.trim() })
  }, 'Save Config');
  const resetBtn = el('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: actions.resetDemo }, 'Reset Demo Data');
  document.getElementById('config-editor').replaceChildren(
    el('div', { class: 'form-row' }, [el('label', {}, 'Institution Name'), instIn]),
    el('div', { class: 'form-row' }, [el('label', {}, 'Daily Substitution Cap'), capIn]),
    el('div', { class: 'action-bar' }, [saveCfgBtn, resetBtn])
  );

  // 5) CSV Import & Templates
  const csvMsg = el('div', { class: 'inline-messages' });
  const facFile = el('input', { type: 'file', accept: '.csv,text/csv' });
  const ttFile = el('input', { type: 'file', accept: '.csv,text/csv' });
  const dlFac = el('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => downloadCsv('faculty_template.csv', ['id,name,dept,subjects,labQualified', ...data.faculty.map((f) => [f.id, f.name, f.dept, f.subjects.join(';'), f.labQualified].map(sanitizeCsvCell).join(','))].join('\n')) }, 'Download Faculty CSV');
  const dlTt = el('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => downloadCsv('timetable_template.csv', ['day,period,facultyId,classId,subject,type', ...data.timetable.slice(0, 15).map((t) => [t.day, t.period, t.facultyId, t.classId, t.subject, t.type].map(sanitizeCsvCell).join(','))].join('\n')) }, 'Download Timetable CSV');

  facFile.onchange = async () => {
    const f = facFile.files?.[0]; if (!f) return;
    const parsed = parseCsv(await f.text());
    if (!parsed.ok) return csvMsg.replaceChildren(...parsed.errors.map((e) => el('p', { class: 'msg-error' }, `Row ${e.row}: ${e.message}`)));
    const val = validateFaculty(parsed.rows);
    if (!val.ok) return csvMsg.replaceChildren(...val.errors.map((e) => el('p', { class: 'msg-error' }, `Row ${e.row} (${e.field}): ${e.message}`)));
    actions.importFaculty(val.data);
    csvMsg.replaceChildren(el('p', { class: 'msg-ok' }, `Imported ${val.data.length} faculty members.`));
  };
  ttFile.onchange = async () => {
    const f = ttFile.files?.[0]; if (!f) return;
    const parsed = parseCsv(await f.text());
    if (!parsed.ok) return csvMsg.replaceChildren(...parsed.errors.map((e) => el('p', { class: 'msg-error' }, `Row ${e.row}: ${e.message}`)));
    const val = validateTimetable(parsed.rows, data.faculty, config);
    if (!val.ok) return csvMsg.replaceChildren(...val.errors.map((e) => el('p', { class: 'msg-error' }, `Row ${e.row} (${e.field}): ${e.message}`)));
    actions.importTimetable(val.data);
    csvMsg.replaceChildren(el('p', { class: 'msg-ok' }, `Imported ${val.data.length} timetable entries.`));
  };

  document.getElementById('csv-import-panel').replaceChildren(
    el('div', { class: 'action-bar' }, [dlFac, dlTt]),
    el('div', { class: 'form-row' }, [el('label', {}, 'Import Faculty CSV'), facFile]),
    el('div', { class: 'form-row' }, [el('label', {}, 'Import Timetable CSV'), ttFile]),
    csvMsg
  );
}

export function renderImpactPanel(state) {
  const { plan, data, config, absences, ledger, date } = state;
  const check = plan ? verifyPlan(plan, { faculty: data.faculty, timetable: data.timetable, absences, ledger, config, date }) : { ok: true, violations: [] };
  const naive = simulateMonth({ faculty: data.faculty, timetable: data.timetable, config, strategy: 'naive' });
  const cc = simulateMonth({ faculty: data.faculty, timetable: data.timetable, config, strategy: 'classcover' });

  const baselineIn = el('input', {
    type: 'number', min: 1, placeholder: 'Time one real manual arrangement (mins)',
    value: state.manualBaselineMins || ''
  });
  const savedOut = el('p', { class: 'msg-ok' }, state.manualBaselineMins ? `Estimated time saved per arrangement: ~${state.manualBaselineMins} min (ClassCover took ${plan?.stats.engineMs ?? 0} ms).` : 'Enter your measured manual arrangement time above to compare.');
  baselineIn.oninput = () => {
    state.manualBaselineMins = baselineIn.value;
    savedOut.textContent = baselineIn.value ? `Estimated time saved per arrangement: ~${baselineIn.value} min (ClassCover took ${plan?.stats.engineMs ?? 0} ms).` : 'Enter your measured manual arrangement time above to compare.';
  };

  document.getElementById('impact-panel').replaceChildren(
    el('div', { class: 'kpi-grid' }, [
      kpiBox(`${plan?.stats.engineMs ?? 0} ms`, 'Engine Compute Time'),
      kpiBox(String(check.violations.length), 'verifyPlan Violations'),
      kpiBox(String(naive.spread), '20-Day Naive Spread'),
      kpiBox(String(cc.spread), '20-Day ClassCover Spread')
    ]),
    el('div', { class: 'form-row' }, [el('label', {}, 'Manual Baseline (minutes per arrangement)'), baselineIn]),
    savedOut
  );

  const logs = data.auditLog || [];
  document.getElementById('security-panel').replaceChildren(
    el('p', { class: 'muted' }, 'CSP enforced (default-src self), zero innerHTML rendering, CSV formula-injection neutralization, and role-based PIN guard.'),
    el('ul', { class: 'absentee-list' }, logs.slice(0, 12).map((l) => el('li', { class: 'abs-item' }, `${l.ts} [${l.role}] ${l.action}: ${l.detail}`)))
  );
}

function kpiBox(val, lbl) {
  return el('div', { class: 'kpi-box' }, [el('div', { class: 'kpi-val' }, val), el('div', { class: 'kpi-lbl' }, lbl)]);
}

function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
