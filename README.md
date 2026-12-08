# ClassCover — Smart Faculty Substitute & Fairness Engine

> **CODEVERSE’26 — Department of Information Technology, St. Joseph’s College (Autonomous), Tiruchirappalli**  
> Theme: *Beyond Information — Transform information into meaningful action.*

---

## 1. Problem
When a faculty member takes sudden emergency or planned leave, the Head of Department (HOD) manually scans the master timetable, finds free staff period-by-period, tries to remember who covered recently, and writes a circular. This manual process is slow, error-prone (double-bookings, missed labs), and unfair (the same helpful teachers get picked repeatedly).

## 2. Solution & Who It Helps
**ClassCover** is a zero-dependency, client-side web application that turns a list of absent faculty into a **conflict-free, fairness-balanced, explained substitute arrangement** in milliseconds, alongside a **WhatsApp-ready and print-ready notice**.

- **College Admin:** Manages departments, grants/revokes HOD timetable editing access, and inspects the security audit log.
- **Department HOD:** Customizes department-wise period timings and year-wise class timetables, marks emergency/planned leave, reviews explained substitute choices, approves over-cap overrides if needed, and publishes notices.
- **Staff Members:** Views personal schedule and assigned cover duties, and submits emergency/planned leave alerts directly to the HOD queue.

## 3. Features
- **Conflict-Free Decision Engine (`src/engine.js`):** Enforces 5 hard rules (absentee exclusion, timetable clash check, no double-booking in plan or confirmed ledger, daily substitution cap, and lab qualification) using most-constrained-first scheduling.
- **Explainable Scoring & Deterministic Ties:** Every row explains *why* the substitute was chosen (free period, department match, subject match, monthly count).
- **Department-Wise & Year-Wise Timetables:** Supports custom period timings per department (e.g., IT vs. CS) and year-wise sections (`I BSc IT-A`, `II BSc IT-A`, etc.).
- **Independent Plan Verifier (`verifyPlan`):** Re-checks every generated or overridden plan independently for 0 violations.
- **WhatsApp & Print Notice:** One-click clipboard copy (with textarea fallback) and `@media print` official slip with HOD signature line.
- **Security & Role Controls:** Strict Content Security Policy (`default-src 'self'`), zero `innerHTML` rendering with user data, CSV formula-injection neutralization, file size/row limits, demo PIN lock (`Admin: 1234`, `HOD: 2026`, `Staff: 1111`), and an action audit log.

## 4. How the Engine Decides
Each eligible candidate is scored (lower is better):

```text
score = w.fairness * monthCount
      + w.dept     * (differentDept ? 1 : 0)
      + w.subject  * (doesNotTeachSubject ? 1 : 0)
      + w.load     * ((teachingPeriodsToday + subsToday) / periodsPerDay)
```

Default weights: `fairness: 10`, `dept: 6`, `subject: 3`, `load: 4`. Ties break deterministically by lower total ledger count, then name A–Z.

## 5. Key Assumptions
- Any faculty member marked absent on a date is excluded as a substitute for that entire date.
- Each arrangement plan covers a single ISO date (`YYYY-MM-DD`).
- Manual arrangement baseline time is entered by the user (not hardcoded or fabricated).
- Client-side PIN lock is a demonstration access-control layer; production deployment should use server-side authentication.

## 6. Invalid & Unexpected Input Handling
- **Non-working days / invalid dates:** Rejects Sundays and malformed ISO dates with clear inline messages.
- **Zero-slot absentees:** Displays an informational notice rather than crashing.
- **CSV validation:** Rejects files > 1 MB or > 5,000 rows, missing columns, unknown `facultyId`, out-of-range periods, and double-booked timetable rows with exact row numbers.
- **Corrupt storage:** Safely falls back to demo defaults and displays a recovery banner.

## 7. How to Run & Test
> **Note:** ES modules do not load over `file://`. Serve the folder over HTTP:

```bash
# Option 1: Python
python3 -m http.server 8080
# or on Windows:
python -m http.server 8080

# Option 2: Node
npx serve .
```

Then open `http://localhost:8080` in your browser.

Run automated unit tests (Node 20+):
```bash
npm test
```

## 8. Project Structure
```text
classcover/
├── index.html
├── package.json
├── README.md
├── .github/
│   ├── pull_request_template.md
│   └── workflows/ci.yml
├── src/
│   ├── engine.js          # Pure scheduling, scoring, verifyPlan, simulateMonth
│   ├── validate.js        # CSV parser & domain validation
│   ├── store.js           # Safe localStorage persistence, PIN & audit helpers
│   ├── ui.js              # Arrange tab, role switcher, notice export
│   ├── ui-panels.js       # Fairness, Timetable/Dept Hours, Staff Portal, Impact
│   ├── styles.css         # Responsive (360px+), accessible, print & reduced-motion
│   └── data/sample.js     # 12 faculty, 6 classes, Mon-Fri timetable & demo scenario
└── tests/
    ├── engine.test.js
    ├── validate.test.js
    └── store.test.js
```

## 9. Design and Motion
- **Ocean Pearl Aura Theme:** Uses layered `mix-blend-mode: multiply` radial/linear gradients over `#faf8f2` with glassmorphic cards, 4-level elevation shadows, and spacing/motion tokens (`120ms / 220ms / 420ms`).
- **Hand-Drawn SVG Icon Sprite:** All icons in `index.html` are hand-drawn 24×24 stroke `1.75` inline SVG symbols (`<use href="#i-...">`) paired with visible text labels.
- **Accessible Motion:** Animations use GPU-composited `transform`, `opacity`, and `stroke-dashoffset` only (staggered card reveal, count-up KPIs, login demo swap, toast notifications, and confirmation confetti), and all non-essential motion disables automatically under `prefers-reduced-motion: reduce`.
- **Login Security Note:** The unified login page is a client-side demonstration gate. Passwords are never persisted to storage; only the non-sensitive display name and optional remembered User ID are stored in `sessionStorage` / `localStorage`.

## 10. Measured Improvement & AI Disclosure
- **Measured Improvement:** The Impact tab reports live `engineMs` execution time, `verifyPlan` violation count (`0`), and 20-day `simulateMonth` fairness spread (Naive alphabetical vs. ClassCover).
- **AI Assistance:** AI pair-programming was used during development to accelerate scaffolding, edge-case testing, and documentation. **No AI is used at runtime** — all substitute decisions are 100% deterministic, auditable, and explainable.

## 10. Git Workflow
Suggested branches and starter issues:
- Branches: `feat/engine`, `feat/ui`, `feat/data-validation`
- Commit prefixes: `feat:`, `test:`, `fix:`, `docs:`
- Ensure `npm test` passes on `main` via GitHub Actions before merging PRs.
