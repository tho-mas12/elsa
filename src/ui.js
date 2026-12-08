/**
 * Main UI controller for ClassCover.
 * Zero innerHTML with user data; all DOM updates use safe node builders / textContent.
 */
import { DEMO_SCENARIO } from './data/sample.js';
import {
  applyOverride, buildPlan, commitPlan, formatNoticeText,
  undoLastCommit, verifyPlan, weekdayOf
} from './engine.js';
import {
  appendAudit, loadState, resetDemoData, saveConfig,
  saveData, saveLedger, verifyRolePin
} from './store.js';
import { el, renderDataPanel, renderFairnessPanel, renderImpactPanel } from './ui-panels.js';
import { validateAbsences } from './validate.js';

const loaded = loadState();
const state = {
  ...loaded,
  role: 'hod',
  deptScope: 'IT',
  staffId: loaded.data.faculty[0]?.id || 'F01',
  locked: false,
  date: DEMO_SCENARIO.date,
  search: '',
  absences: [],
  pinned: {},
  overCapApprove: {},
  plan: null,
  selectedClass: loaded.data.classes[0]?.id || '',
  manualBaselineMins: ''
};

function showBanner(msg) {
  const b = document.getElementById('global-banner');
  if (!msg) { b.classList.add('hidden'); b.textContent = ''; return; }
  b.textContent = msg;
  b.classList.remove('hidden');
}

function logAction(action, detail) {
  state.data.auditLog = appendAudit(state.data.auditLog, state.role.toUpperCase(), action, detail);
  saveData(state.data);
}

function initHeaderControls() {
  document.getElementById('institution-subtitle').textContent = state.config.institution;
  const depts = [...new Set(state.data.faculty.map((f) => f.dept))];
  const deptSel = document.getElementById('dept-scope-select');
  deptSel.replaceChildren(...depts.map((d) => el('option', { value: d }, d)));
  if (!depts.includes(state.deptScope)) state.deptScope = depts[0] || 'IT';
  deptSel.value = state.deptScope;

  const staffSel = document.getElementById('staff-self-select');
  staffSel.replaceChildren(...state.data.faculty.map((f) => el('option', { value: f.id }, `${f.name} (${f.dept})`)));
  staffSel.value = state.staffId;
}

function syncRoleVisibility() {
  document.getElementById('dept-scope-wrap').classList.toggle('hidden', state.role !== 'hod');
  document.getElementById('staff-self-wrap').classList.toggle('hidden', state.role !== 'staff');
}

function setupTabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[role="tabpanel"]')];
  function activate(tab) {
    tabs.forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
    });
    panels.forEach((p) => p.classList.toggle('hidden', p.id !== tab.getAttribute('aria-controls')));
    if (tab.id === 'tab-fairness') renderFairnessPanel(state);
    if (tab.id === 'tab-data') renderDataPanel(state, actions);
    if (tab.id === 'tab-impact') renderImpactPanel(state);
  }
  tabs.forEach((t, idx) => {
    t.addEventListener('click', () => activate(t));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { const n = tabs[(idx + 1) % tabs.length]; n.focus(); activate(n); }
      if (e.key === 'ArrowLeft') { const p = tabs[(idx - 1 + tabs.length) % tabs.length]; p.focus(); activate(p); }
    });
  });
}

function renderAbsenteeList() {
  const list = document.getElementById('absentee-list');
  const q = state.search.toLowerCase();
  const absMap = new Map(state.absences.map((a) => [a.facultyId, a]));
  const visible = state.data.faculty.filter((f) => f.name.toLowerCase().includes(q) || f.dept.toLowerCase().includes(q));

  if (!visible.length) { list.replaceChildren(el('p', { class: 'muted' }, 'No matching faculty found.')); return; }

  list.replaceChildren(...visible.map((f) => {
    const rec = absMap.get(f.id);
    const checked = Boolean(rec);
    const mainCb = el('input', {
      type: 'checkbox', id: `abs-${f.id}`,
      ...(checked ? { checked: 'checked' } : {}),
      onChange: () => {
        if (mainCb.checked) state.absences.push({ facultyId: f.id, periods: 'all' });
        else state.absences = state.absences.filter((a) => a.facultyId !== f.id);
        recompute();
      }
    });
    const top = el('div', { class: 'abs-top' }, [
      mainCb,
      el('label', { for: `abs-${f.id}` }, `${f.name} (${f.dept}${f.labQualified ? ', Lab' : ''})`)
    ]);

    const children = [top];
    if (rec) {
      const modeSel = el('select', {
        'aria-label': `Leave mode for ${f.name}`,
        onChange: () => {
          rec.periods = modeSel.value === 'all' ? 'all' : [1];
          recompute();
        }
      }, [
        el('option', { value: 'all', ...(rec.periods === 'all' ? { selected: 'selected' } : {}) }, 'Full day'),
        el('option', { value: 'specific', ...(rec.periods !== 'all' ? { selected: 'selected' } : {}) }, 'Specific periods')
      ]);

      const periodRow = el('div', { class: 'abs-periods' }, [modeSel]);
      if (Array.isArray(rec.periods)) {
        const pCount = state.config.deptSettings?.[f.dept]?.periodsPerDay || state.config.periodsPerDay;
        for (let p = 1; p <= pCount; p++) {
          const pCb = el('input', {
            type: 'checkbox',
            ...(rec.periods.includes(p) ? { checked: 'checked' } : {}),
            onChange: () => {
              const set = new Set(rec.periods);
              if (pCb.checked) set.add(p); else set.delete(p);
              rec.periods = [...set].sort((a, b) => a - b);
              recompute();
            }
          });
          periodRow.appendChild(el('label', { class: 'period-chip' }, [pCb, `P${p}`]));
        }
      }
      children.push(periodRow);
    }
    return el('div', { class: 'abs-item' }, children);
  }));
}

function renderLeaveInbox() {
  const box = document.getElementById('leave-inbox');
  const pending = (state.data.leaveRequests || []).filter((r) => r.date === state.date);
  if (!pending.length) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  const facMap = new Map(state.data.faculty.map((f) => [f.id, f]));
  box.replaceChildren(
    el('strong', {}, `Incoming Leave Alerts (${pending.length}): `),
    ...pending.map((r) => el('button', {
      type: 'button', class: 'btn btn-sm btn-ghost',
      onClick: () => {
        if (!state.absences.some((a) => a.facultyId === r.facultyId)) state.absences.push({ facultyId: r.facultyId, periods: 'all' });
        recompute();
      }
    }, `+ Apply ${facMap.get(r.facultyId)?.name || r.facultyId}`))
  );
}

function renderPlan() {
  const tbody = document.getElementById('plan-tbody');
  const facMap = new Map(state.data.faculty.map((f) => [f.id, f]));
  const plan = state.plan;

  if (!plan || (plan.assignments.length === 0 && plan.unresolved.length === 0)) {
    tbody.replaceChildren(el('tr', {}, [el('td', { colspan: 6 }, 'No affected classes for the selected date and absentees.')]));
    document.getElementById('plan-summary').textContent = 'Select absent faculty or click "Load demo scenario".';
    document.getElementById('verify-text').textContent = 'Ready';
    return;
  }

  const check = verifyPlan(plan, { faculty: state.data.faculty, timetable: state.data.timetable, absences: state.absences, ledger: state.ledger, config: state.config, date: state.date });
  document.getElementById('verify-text').textContent = check.ok ? `Verified: 0 violations (${plan.stats.engineMs} ms)` : `${check.violations.length} violation(s)`;
  document.getElementById('plan-summary').textContent = `${plan.stats.assigned}/${plan.stats.slotsTotal} assigned, ${plan.stats.unresolved} unresolved, ${plan.stats.distinctSubstitutes} distinct substitutes.`;

  document.getElementById('print-inst').textContent = state.config.institution;
  document.getElementById('print-meta').textContent = `Substitute Arrangement — ${weekdayOf(state.date)}, ${state.date} | Dept Scope: ${state.role === 'hod' ? state.deptScope : 'All'}`;

  const rows = [
    ...plan.assignments.map((a) => ({ kind: 'assigned', data: a, period: a.slot.period })),
    ...plan.unresolved.map((u) => ({ kind: 'unresolved', data: u, period: u.slot.period }))
  ].sort((a, b) => a.period - b.period);

  tbody.replaceChildren(...rows.map((item) => {
    const slot = item.data.slot;
    const cls = state.data.classes.find((c) => c.id === slot.classId);
    const timings = state.config.deptSettings?.[cls?.dept || 'IT']?.timings || [];
    const timeStr = timings[slot.period - 1] ? ` (${timings[slot.period - 1]})` : '';
    const absName = facMap.get(slot.absentId)?.name || slot.absentId;

    const sel = el('select', { 'aria-label': `Override substitute for ${slot.classId} P${slot.period}` }, [
      el('option', { value: '' }, '-- Select substitute --'),
      ...state.data.faculty.map((f) => el('option', {
        value: f.id,
        ...(item.kind === 'assigned' && item.data.substituteId === f.id ? { selected: 'selected' } : {})
      }, `${f.name} (${f.dept}${f.labQualified ? ', Lab' : ''})`))
    ]);
    const capCb = el('input', {
      type: 'checkbox',
      ...(state.overCapApprove[slot.key] ? { checked: 'checked' } : {}),
      onChange: () => { state.overCapApprove[slot.key] = capCb.checked; }
    });
    sel.onchange = () => {
      if (!sel.value) return;
      const res = applyOverride(state.plan, slot.key, sel.value, {
        faculty: state.data.faculty, timetable: state.data.timetable,
        absences: state.absences, ledger: state.ledger, config: state.config, date: state.date
      }, { approveOverCap: Boolean(state.overCapApprove[slot.key]) });
      const fb = document.getElementById('override-feedback');
      if (res.error) { fb.replaceChildren(el('p', { class: 'msg-error' }, res.error)); renderPlan(); return; }
      state.plan = res.plan;
      state.pinned[slot.key] = sel.value;
      logAction('OVERRIDE', `${slot.key} -> ${facMap.get(sel.value)?.name}`);
      fb.replaceChildren(el('p', { class: 'msg-ok' }, res.warnings[0] || `Updated ${slot.classId} P${slot.period}.`));
      renderPlan();
    };

    const subCell = el('td', {}, [sel, el('label', { class: 'period-chip' }, [capCb, 'Approve over-cap'])]);
    const badge = item.kind === 'unresolved'
      ? el('span', { class: 'status-badge st-unresolved' }, '⚠ Unresolved')
      : item.data.pinned
        ? el('span', { class: 'status-badge st-overridden' }, '✎ Overridden')
        : el('span', { class: 'status-badge st-assigned' }, '✓ Assigned');
    const detail = item.kind === 'unresolved'
      ? el('div', {}, [badge, el('p', { class: 'muted' }, `${item.data.reason} — ${item.data.suggestion}`)])
      : el('div', {}, [badge, el('p', { class: 'muted' }, item.data.reasons.join(' • '))]);

    return el('tr', { class: item.kind === 'unresolved' ? 'row-unresolved' : '' }, [
      el('td', {}, `P${slot.period}${timeStr}`),
      el('td', {}, `${slot.classId} (${slot.type})`),
      el('td', {}, slot.subject),
      el('td', {}, absName),
      subCell,
      el('td', {}, [detail])
    ]);
  }));
}

function recompute() {
  renderAbsenteeList();
  renderLeaveInbox();
  const msgBox = document.getElementById('arrange-messages');
  const val = validateAbsences(state.absences, state.data.faculty, state.config, state.date, state.data.timetable);
  const msgs = [
    ...val.errors.map((e) => el('p', { class: 'msg-error' }, e.message)),
    ...val.infos.map((i) => el('p', { class: 'msg-info' }, i))
  ];
  msgBox.replaceChildren(...msgs);

  if (!val.ok) {
    state.plan = { assignments: [], unresolved: [], stats: { slotsTotal: 0, assigned: 0, unresolved: 0, distinctSubstitutes: 0, engineMs: 0 } };
    renderPlan();
    return;
  }
  state.plan = buildPlan({
    faculty: state.data.faculty, timetable: state.data.timetable,
    absences: state.absences, ledger: state.ledger, config: state.config,
    date: state.date, pinned: state.pinned
  });
  renderPlan();
}

const actions = {
  submitLeaveRequest(facultyId) {
    state.data.leaveRequests = [...(state.data.leaveRequests || []), { facultyId, date: state.date }];
    logAction('LEAVE_REQUEST', `${facultyId} for ${state.date}`);
    saveData(state.data);
    recompute();
    showBanner(`Leave request submitted for ${state.date}. Switch to Arrange tab to process.`);
  },
  upsertTimetableSlot(entry) {
    if (!entry.subject) return showBanner('Subject is required to save a timetable slot.');
    const others = state.data.timetable.filter((t) => !(t.classId === entry.classId && t.day === entry.day && t.period === entry.period));
    state.data.timetable = [...others, entry];
    logAction('TT_EDIT', `${entry.classId} ${entry.day} P${entry.period} -> ${entry.subject}`);
    saveData(state.data);
    renderDataPanel(state, actions);
    recompute();
  },
  updateDeptTimings(dept, raw) {
    const arr = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!arr.length) return showBanner('Enter at least one period timing.');
    state.config.deptSettings[dept] = { ...(state.config.deptSettings[dept] || {}), periodsPerDay: arr.length, timings: arr };
    logAction('DEPT_HOURS', `${dept} updated (${arr.length} periods)`);
    saveConfig(state.config);
    renderDataPanel(state, actions);
    recompute();
  },
  toggleHodAccess(dept, enabled) {
    state.config.deptSettings[dept] = { ...(state.config.deptSettings[dept] || {}), hodEditEnabled: enabled };
    logAction('HOD_ACCESS', `${dept} edit=${enabled}`);
    saveConfig(state.config);
    renderDataPanel(state, actions);
  },
  updateConfig(patch) {
    if (patch.dailyCap >= 1) state.config.dailyCap = patch.dailyCap;
    if (patch.institution) state.config.institution = patch.institution;
    saveConfig(state.config);
    initHeaderControls();
    recompute();
  },
  importFaculty(fac) { state.data.faculty = fac; saveData(state.data); initHeaderControls(); recompute(); },
  importTimetable(tt) { state.data.timetable = tt; saveData(state.data); renderDataPanel(state, actions); recompute(); },
  resetDemo() {
    const fresh = resetDemoData();
    state.ledger = fresh.ledger; state.config = fresh.config; state.data = fresh.data;
    state.absences = []; state.pinned = {};
    initHeaderControls();
    renderDataPanel(state, actions);
    recompute();
    showBanner('Restored college demo data.');
  }
};

function setupEvents() {
  document.getElementById('plan-date').addEventListener('change', (e) => { state.date = e.target.value; recompute(); });
  document.getElementById('absent-search').addEventListener('input', (e) => { state.search = e.target.value; renderAbsenteeList(); });
  document.getElementById('demo-scenario-btn').addEventListener('click', () => {
    state.date = DEMO_SCENARIO.date;
    document.getElementById('plan-date').value = state.date;
    state.absences = JSON.parse(JSON.stringify(DEMO_SCENARIO.absences));
    state.pinned = {};
    recompute();
  });
  document.getElementById('dept-scope-select').addEventListener('change', (e) => { state.deptScope = e.target.value; });
  document.getElementById('staff-self-select').addEventListener('change', (e) => { state.staffId = e.target.value; });

  const pinDlg = document.getElementById('pin-dialog');
  const pinErr = document.getElementById('pin-error');
  let pendingRole = null;
  document.getElementById('role-select').addEventListener('change', (e) => {
    if (!state.locked) { state.role = e.target.value; syncRoleVisibility(); return; }
    pendingRole = e.target.value;
    pinErr.classList.add('hidden');
    pinDlg.showModal();
  });
  document.getElementById('lock-toggle-btn').addEventListener('click', (e) => {
    state.locked = !state.locked;
    e.target.textContent = state.locked ? '🔒 PIN Locked' : '🔓 Unlocked';
  });
  document.getElementById('pin-cancel-btn').addEventListener('click', () => {
    document.getElementById('role-select').value = state.role;
    pinDlg.close();
  });
  document.getElementById('pin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const pin = document.getElementById('pin-input').value;
    if (!verifyRolePin(pendingRole, pin)) {
      pinErr.textContent = 'Invalid PIN for selected role.';
      pinErr.classList.remove('hidden');
      return;
    }
    state.role = pendingRole;
    document.getElementById('pin-input').value = '';
    pinDlg.close();
    syncRoleVisibility();
  });

  document.getElementById('copy-whatsapp-btn').addEventListener('click', async () => {
    if (!state.plan) return;
    const text = formatNoticeText(state.plan, {
      date: state.date, deptLabel: state.role === 'hod' ? `Dept of ${state.deptScope}` : 'All Departments',
      facultyMap: new Map(state.data.faculty.map((f) => [f.id, f])),
      timings: state.config.deptSettings?.[state.deptScope]?.timings || []
    });
    const fb = document.getElementById('override-feedback');
    try {
      await navigator.clipboard.writeText(text);
      fb.replaceChildren(el('p', { class: 'msg-ok' }, 'WhatsApp notice copied to clipboard!'));
    } catch {
      document.getElementById('whatsapp-textarea').value = text;
      document.getElementById('whatsapp-fallback').classList.remove('hidden');
      fb.replaceChildren(el('p', { class: 'msg-info' }, 'Clipboard blocked; copy from the text box below.'));
    }
  });
  document.getElementById('print-notice-btn').addEventListener('click', () => window.print());
  document.getElementById('commit-ledger-btn').addEventListener('click', () => {
    if (!state.plan || !state.plan.assignments.length) return;
    state.ledger = commitPlan(state.ledger, state.plan, state.date);
    saveLedger(state.ledger);
    logAction('COMMIT_LEDGER', `${state.plan.assignments.length} substitutions on ${state.date}`);
    document.getElementById('override-feedback').replaceChildren(el('p', { class: 'msg-ok' }, 'Confirmed & saved to fairness ledger.'));
    recompute();
  });
  document.getElementById('undo-ledger-btn').addEventListener('click', () => {
    state.ledger = undoLastCommit(state.ledger);
    saveLedger(state.ledger);
    logAction('UNDO_LEDGER', 'Reverted last committed batch');
    document.getElementById('override-feedback').replaceChildren(el('p', { class: 'msg-info' }, 'Reverted last confirmed ledger batch.'));
    recompute();
  });
}

if (loaded.notice) showBanner(loaded.notice);
initHeaderControls();
syncRoleVisibility();
setupTabs();
setupEvents();
recompute();
