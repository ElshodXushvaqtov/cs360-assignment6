# Refactoring Notes — CS360 Assignment 6

**Student:** Elshodbek Xushvaqtov (240444)
**Branch:** `refactor/code-improvement`

## 1. Baseline

Before changing any code I created the `refactor/code-improvement` branch and saved the starting state in `evidence/before/`:

| Check | Result |
|---|---|
| `npm run lint` | 0 errors, **9 warnings** (`evidence/before/lint.txt`) |
| `npm test` | **4 / 4 pass** (`evidence/before/test.txt`) |
| `npm start` | sample report (`evidence/before/cli-output.txt`) |

Baseline ESLint warnings:

| File:line | Rule | Message |
|---|---|---|
| `src/format.js:9` | no-magic-numbers | `3600000` |
| `src/report.js:28` | max-lines-per-function | `buildMaintenanceReport` has 81 lines (max 40) |
| `src/report.js:28` | max-statements | 44 statements (max 18) |
| `src/report.js:28` | complexity | complexity 17 (max 6) |
| `src/report.js:68` | no-magic-numbers | `72` |
| `src/report.js:70` | no-magic-numbers | `24` |
| `src/report.js:79` | no-magic-numbers | `3` |
| `src/week.js:13` | no-magic-numbers | `3600000` |
| `src/week.js:13` | no-magic-numbers | `24` |

## 2. Diagnosis: the four smells

All line numbers below refer to the **original starter code**.

### Smell 1: Duplicated logic (date arithmetic)
- `src/format.js:2-9`: `hoursSince` parses two dates, checks both for `NaN`, then divides the difference by `3600000`.
- `src/week.js:6-13`: `isOverdueFor` repeats the same parse, the same `NaN` check and the same `/ 3600000` division.
- **Evidence:** ESLint flags `3600000` in both files (`format.js:9`, `week.js:13`). If the date rule changed, it would have to be fixed in two places.

### Smell 2: Long function
- `src/report.js:28-118`: `buildMaintenanceReport` does four separate jobs in one 81-line function: it validates and counts statuses (lines 33-63), assigns priority (65-83), sorts (86-94) and formats the text (96-117).
- **Evidence:** three ESLint warnings at `report.js:28` (81 lines, 44 statements, complexity 17).

### Smell 3: Hard-coded policy values
- `src/report.js:68`: `age >= 72` (age threshold for HIGH)
- `src/report.js:70`: `age >= 24` (age threshold for MEDIUM)
- `src/report.js:79`: `x === "HIGH" ? 3 : x === "MEDIUM" ? 2 : 1` (priority ranks)
- `src/report.js:4-10`: `statusRank` table, and `src/report.js:12-26`: `statusLabel` if-chain (status labels)
- `src/week.js:13`: `>= 24` (overdue threshold)
- **Evidence:** `no-magic-numbers` warnings at `report.js:68, 70, 79` and `week.js:13`. Business rules are spread through the logic, and two different rules (MEDIUM age vs overdue) share the same unexplained `24`.

### Smell 4: Unclear names and branching
- `src/report.js:33`: `const d = []` (the list of report rows)
- `src/report.js:34`: `let n = 0` (total count)
- `src/report.js:65`: `let x;` (the priority)
- `src/report.js:12`: parameter `st`; `src/week.js:6-7`: `a`, `b`
- `src/report.js:66-74`: a four-branch `if/else` where two branches give the same result (`"HIGH"`), so the actual rule ("high impact **or** old") is hidden.
- `src/report.js:79`: a nested ternary.

## 3. Refactors

Each refactor is one commit. After every commit I ran `npm test` (4 / 4 pass) and diffed `npm start` against the baseline (identical).

### RF-01: Shared date helper (commit `eedc888`)
- **Change:** new `src/dates.js` with `elapsedHours(fromText, toText)`, which holds the one copy of the parse / `NaN` check / `MS_PER_HOUR` division. `hoursSince` and `isOverdueFor` now call it.
- **Behavior note:** `isOverdueFor` used to compare *fractional* hours with 24, and the helper returns *floored, non-negative* hours. For a `>= 24` check these are equivalent (`floor(h) >= 24` ⇔ `h >= 24`, and clamping negatives to 0 never crosses 24). An invalid date gives `NaN`, and `NaN >= 24` is `false`, so invalid dates are still never overdue.
- **Benefit:** date rules live in one place; the millisecond constant is named.

### RF-02: Decompose `buildMaintenanceReport` (commit `7b93221`)
- **Change:** split into small single-purpose functions:
  - **counting:** `countRequests`
  - **priority:** `requestAge`, `assignPriority`, `toReportRow`
  - **sorting:** `compareRows`
  - **formatting:** `formatSummary`, `formatRow`
  
  `buildMaintenanceReport` is now about 10 lines that just connect these steps.
- **Behavior note:** invalid dates still throw `Invalid date in request <id>` before any counting. The sort is stable and gets the same input order, so ties come out in the same order.
- **Benefit:** the length, statement-count and complexity warnings are gone (9 → 4 warnings), and each step can be read and tested on its own.

### RF-03: Extract policy to `src/policy.js` (commit `edea9fb`)
- **Change:** `HIGH_PRIORITY_AGE_HOURS` (72), `MEDIUM_PRIORITY_AGE_HOURS` (24), `OVERDUE_AGE_HOURS` (24), `PRIORITY`, `PRIORITY_RANK`, `STATUS_RANK`, `STATUS_LABEL` and `DEFAULT_STATUS_LABEL` now live in one module. The `statusLabel` if-chain became a table lookup.
- **Benefit:** a change to a business rule is now a one-line change in one file. The two different "24" rules have separate names, so changing one does not silently change the other. All `no-magic-numbers` warnings are gone (4 → **0**).

### RF-04: Domain names and named predicates (commit `7481e46`)
- **Change:** `d → rows`, `n → total`, `x → priority`, `st → status`, `item → request / row`, `age → ageHours`. The priority if/else became two named predicates, `isHighPriority(impact, ageHours)` and `isMediumPriority(impact, ageHours)`, with early returns. The nested ternary became `PRIORITY_RANK[priority]`. `week.js` gained `isClosed(status)`.
- **Benefit:** the code reads like the business rule: "HIGH if high impact or older than 72h; MEDIUM if medium impact or older than 24h; else LOW".

## 4. Verification

| Check | Before | After |
|---|---|---|
| ESLint warnings | 9 | **0** (`evidence/after/lint.txt`) |
| Tests | 4 / 4 pass | **4 / 4 pass** (`evidence/after/test.txt`) |
| `buildMaintenanceReport` | 81 lines, complexity 17 | ~10 lines, complexity 2 |
| CLI output | baseline | **byte-identical** (`evidence/cli-output-diff.txt`) |

The commit history is in `evidence/git-log.txt`. GitHub screenshots of the branch, commits and pull request are in `evidence/screenshots/`.
