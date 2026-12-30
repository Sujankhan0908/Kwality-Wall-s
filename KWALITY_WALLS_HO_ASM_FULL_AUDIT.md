# KWALITY WALL'S — SCOOP CLUB
# COMPLETE HO + ASM DASHBOARD AUDIT

**Audit Date:** 29 December 2026  
**Scope:** Read-only technical, functional, business-rule, and mock-data audit of the entire HO Admin Dashboard and ASM Dashboard repository (`c:\Sujan\kwality walls\HO-dashboard`).  
**Baseline:** Confirmed scope rules (Section 4 of audit brief) take precedence over mock designs (`Scoop_Club_Rewards_PWA_Mock_Journey_v2.pdf`) and existing prototype UI.

---

## Section 1 – Project Overview

### 1.1 Current Architecture
The project is a **frontend-only, single-repository prototype** built with **React 19**, **TypeScript 5.8**, **Vite 8**, and **TanStack Start / TanStack Router**. It hosts both the **HO Admin Dashboard** (`/`, `/regions`, `/team`, `/uploads`, `/scoops`, `/rewards`, `/rules`, `/broadcasts`, `/reports`, `/settings`) and the **ASM Dashboard** (`/asm/dashboard`, `/asm/team`, `/asm/outlets`, `/asm/league`, `/asm/exports`, `/asm/profile`) inside one application, sharing a single in-memory React Context store ([src/lib/store.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/lib/store.tsx)) and mock dataset ([src/lib/mock-data.ts](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/lib/mock-data.ts)).

### 1.2 Technology Stack
- **UI & Framework:** React `^19.2.0`, TypeScript `^5.8.3` (strict mode in [tsconfig.json](file:///c:/Sujan/kwality%20walls/HO-dashboard/tsconfig.json)), Vite `8.1.7`, Nitro `3.0.260603-beta` ([vite.config.ts](file:///c:/Sujan/kwality%20walls/HO-dashboard/vite.config.ts)).
- **Routing & State:** `@tanstack/react-router` `1.170.42`, `@tanstack/react-start` `1.168.61`, `@tanstack/react-query` `^5.101.1` (provider mounted in [src/routes/__root.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/routes/__root.tsx), unused), React Context `StoreProvider`.
- **Styling & Components:** Tailwind CSS `^4.3.5` ([src/styles.css](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/styles.css)), shadcn/ui (`new-york`, 48 primitives in `src/components/ui/`), `lucide-react` `^0.575.0`, `recharts` `^2.15.4`, `sonner` `^2.0.7`, `zod` `^4.6.7`.
- **Testing & Linting:** Vitest `^4.1.12`, Testing Library, ESLint `^9.32.0`, Prettier `^3.7.3`.

### 1.3 HO & ASM Folder Structure
- `src/ho/layouts/` (`app-sidebar.tsx`, `top-bar.tsx`, `nav.ts`) & `src/ho/pages/` (10 page implementations)
- `src/asm/layouts/` (`asm-sidebar.tsx`, `asm-top-bar.tsx`, `asm-nav.ts`), `src/asm/components/` (`member-detail-sheet.tsx`), & `src/asm/pages/` (6 page implementations)
- `src/shared/components/` (`brand-mark.tsx`, `data-table.tsx`, `filter-select.tsx`, `kpi-card.tsx`, `page-header.tsx`, `section-card.tsx`, `section-pending.tsx`, `segmented.tsx`, `status-badge.tsx`)
- `src/lib/` (`mock-data.ts`, `store.tsx`, `format.ts`, `metrics.ts`, `export.ts`, `utils.ts`)
- `src/routes/` (17 thin TanStack Router entry files + `__root.tsx` shell switcher)
- `public/assets/branding/` (`kwality-walls-red.png`, `kwality-walls-white.png`)

---

## Section 2 – HO Dashboard Audit (All 10 Pages)

| Page | Route & File | UI & Design | Working Functionality | Incomplete / Issues | Business-Rule / Mock-Data Issues |
|---|---|---|---|---|---|
| **1. Overview** | `/` ([overview-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/overview-page.tsx)) | Consistent red/white layout, 6 KPIs, 3 charts, table, upload card, ASM standings. | Period (`season`/`december`) & region URL filters, table sorting, CSV exports, links to `/uploads` & `/team`. | `"Next scheduled upload: Fri, 18 Dec, 10:30"` is hardcoded; `asms` & `redemptionCategories` bypass `useStore()`. | Shows billing KPIs (`Billed`, `Billed ₹8K+`, `Placed not billed`) and `2 Scoops = ₹1` conversion (both conflict with confirmed scope). |
| **2. Regions** | `/regions` ([regions-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/regions-page.tsx)) | 6 region cards, 2 bar charts, comparison table, detail `Sheet`. | Period toggle, search, sorting, CSV export, row/card drilldown `Sheet`. | Read-only (target edit removed in cleanup). | Includes billing mix chart (outside confirmed scope). `asms` in detail sheet is static. |
| **3. Team & Users** | `/team` ([team-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/team-page.tsx)) | 4 KPIs, `Directory` & `ASM mapping` tabs, Add/Edit dialog. | URL-synced search/filters, sorting, pagination, CSV export, Add/Edit user & Activate/Deactivate in memory. | Directory shows 66 sample users while KPI hint says `4,812` programme users. | Allows adding users with any role; no mobile/email whitelist validation or OTP-first-login state. |
| **4. Data Uploads** | `/uploads` ([uploads-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/uploads-page.tsx)) | 5 KPIs, upload dialog, history table, details `Sheet`. | Drag/drop & browse, `.csv`/`.xlsx`/`.xls` & 25 MB validation, simulated 900ms upload, filters, error CSV export. | **Does not parse actual files**; SFTP is label-only; `"Fri, 18 Dec"` vs Tuesday/Friday vs monthly scope conflict. | Includes `Outlet Sales` / billing dump categories (billing is out of scope); `upload` does not update `users` or `regions`. |
| **5. Scoops Management** | `/scoops` ([scoops-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/scoops-page.tsx)) | 4 KPIs, 3 tabs (`Transaction History`, `User Scoop Balances`, `Audit Trail`), 2-step `Adjust Scoops` dialog. | Filters, date range, CSV exports, user/tx detail sheets, manual Credit/Debit with balance check & immutable audit log. | `totalEarned` in balances tab uses a `0.35` multiplier heuristic when no ledger redemption exists. | Uses `2 Scoops = ₹1` and includes `Billing Bonus` transaction type (both conflict with confirmed scope). |
| **6. Rewards Catalogue** | `/rewards` ([rewards-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/rewards-page.tsx)) | 4 KPIs, table, Add/Edit dialog, simple Details `Sheet`, Activate/Deactivate `AlertDialog`. | Search, category/status filters, clear filters, CSV export, Add/Edit reward, status toggle. | Stock-out & deactivation rules are unconfirmed in scope; no TDS/OTP config visible here. | Uses `2 Scoops = ₹1` (`₹` equivalent); categories (`Merchandise`, `Vouchers`, etc.) differ from Overview's `redemptionCategories` (`Food`, `White goods`, etc.). |
| **7. Scoop Rules** | `/rules` ([rules-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/rules-page.tsx)) | 5 KPIs, `By Role & Category` + `All Rules Table`, Add/Edit dialog, Details `Sheet`, Deactivate/Activate `AlertDialog`. | Search, role/category/status filters, CSV export, Add/Edit rule, status toggle. | Rule edits do not affect any earning calculation. | **Major Scope Conflict:** Implements mock-deck rules (`25/40/50` = `8K/14K/20K`, `₹10K/₹15K` billing bonus, `2 Scoops = ₹1`) instead of confirmed scope (`RSSM 1:1`, `BDA 3:1`, `CSO 3:1`, `1:1` value, no billing earnings). |
| **8. Broadcasts** | `/broadcasts` ([broadcasts-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/broadcasts-page.tsx)) | 4 KPIs, table, Create/Edit dialog with Preview, Details `Sheet`, Publish/Delete confirmations. | Search, 4 filters, Duplicate, Save Draft, Schedule, Publish Now (simulated), CSV export. | Simulated Push/SMS only; no real delivery. | **Scope Conflict:** Broadcasts module is **not in the confirmed scope document** (mock design only). |
| **9. Reports** | `/reports` ([reports-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/reports-page.tsx)) | 4 KPIs, filter bar, 3 charts, 6 report tables (A–F). | Month/Region/Role/Category filters, search, sorting, CSV exports. | `fromDate`/`toDate` inputs do not filter regional/billing/stone tables; `Rewards` & `Stones` tables ignore `regionFilter`. | Section D (`Outlet Billing`) & `2 Scoops = ₹1` conflict with confirmed scope. `outletBillingByRegion` & `stonePerformanceData` are static arrays. |
| **10. Settings** | `/settings` ([settings-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/pages/settings-page.tsx)) | 4 tabs (`Programme & Season`, `Notifications`, `Profile & Permissions`, `Audit & System`), search, Reset. | Edit/Save/Cancel per section, `seasonPlanInput` validated integer input, season/reset confirmations, role matrix, session audit log. | `TopBar` "Sign out" is a toast; `TopBar` `alerts` are static; permission matrix does not enforce runtime guards. | `2 Scoops = ₹1` read-only, `Tuesday and Friday` refresh, and SFTP placeholder reflect mock deck rather than confirmed monthly upload / `1:1` scope. |

**Global HO Shell Issues:**
- [src/ho/layouts/top-bar.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/ho/layouts/top-bar.tsx): `alerts` (3 items) are hardcoded; `"Sign out"` shows a toast (`"Sign-in is not part of this demo."`); `Ctrl+K` Command Palette searches only `users.slice(0, 40)`.

---

## Section 3 – ASM Dashboard Audit (All 6 Pages)

**Critical Scope Finding:** Under the confirmed scope, **ASM is a report-viewing role only** (receives backend reports for their region; no operational editing permissions). Several implemented ASM features (Nudges, ASM league management/switching, outlet drilldowns based on billing) come from the mock journey PDF and are **scope conflicts**.

| Page | Route & File | UI & Design | Working Functionality | Incomplete / Scope Conflicts |
|---|---|---|---|---|
| **1. Dashboard** | `/asm/dashboard` ([asm-dashboard-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/asm-dashboard-page.tsx)) | Red ASM sidebar + white `#FFFFFF` / `#F5F5F5` cards + `#222222` text. 6 KPIs, table, weekly chart, League Standing, Needs Attention. | Period (`December`/`Season`), Role, Member filters; CSV export; sorting; `MemberDetailSheet` drilldown; Team Nudge dialog. | **Scope Conflicts:** `Send Nudge` (operational action), billing KPIs (`Billed`, `₹8K+`, `Unbilled`), and `ASM league` are not in confirmed report-only ASM scope. Weekly chart scales national `weeklyDecember` rather than real ASM weekly data. |
| **2. Team Members** | `/asm/team` ([team-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/team-page.tsx)) | 4 KPIs, 11-column table, `MemberDetailSheet`. | Search, Role & Performance filters, sorting, CSV export, Nudge modal. | Shows billing & unbilled columns and Nudge button (scope conflict). |
| **3. Outlets** | `/asm/outlets` ([outlets-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/outlets-page.tsx)) | 5 KPIs, 10-column table, Outlet Detail `Sheet`. | Search, Billing Status / Member / 15+ days / Month filters, sorting, CSV export. | **Scope Conflict:** Outlet-level qualification and billing tracking are explicitly outside confirmed scope. |
| **4. League Standing** | `/asm/league` ([league-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/league-page.tsx)) | 4 KPIs, 3 league cards, leaderboard table. | League filter, search, sorting, CSV export. | **Scope Conflict:** Scope defines Regional monthly + National overall leagues per role (`RSSM`/`BDA`/`CSO`), not ASM leagues (`Bade Sahab`, `Major Iqbal`, `Rehman Dakait`). |
| **5. Exports** | `/asm/exports` ([exports-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/exports-page.tsx)) | 6 cards covering 5 CSV export reports + scope info. | Role & billing status filters, dynamic record counts, `downloadCsv` exports. | Unbilled / 15+ days / ASM League exports depend on unconfirmed mock features. |
| **6. Profile** | `/asm/profile` ([profile-page.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/asm/pages/profile-page.tsx)) | Profile card, 4 team stats, Demo ASM Switcher, Nudge history. | Switching `activeAsmId` updates all 6 ASM pages + `AsmTopBar`; displays session `nudges`. | Nudge log & ASM switcher are demo/mock-only features. |

---

## Section 4 – Cross-Dashboard Audit

- **Shared Store & Types:** Both HO and ASM consume `useStore()` from [src/lib/store.tsx](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/lib/store.tsx) (`regions`, `users`, `uploads`, `rewards`, `rules`, `broadcasts`, `ledger`, `scoopAdjustments`, `outlets`, `nudges`, `activeAsmId`, `settings`).
- **Synchronization:**
  - Editing/deactivating a user in HO `/team` or adjusting Scoops in HO `/scoops` immediately updates ASM `/asm/dashboard`, `/asm/team`, and `MemberDetailSheet`.
  - Switching `activeAsmId` in ASM updates all 6 ASM pages.
- **Discrepancies Across Dashboards:**
  - **HO vs ASM Scope:** HO `Overview` & `Regions` use `regions` (`4,812` users) while ASM uses `users` (`48` field users, `4` per ASM) and `outlets` (`8` per field user).
  - **Role Permissions:** `settings.tsx` defines a `rolePermissions` matrix, but neither HO nor ASM enforces it at runtime; there is no auth/login gate.
  - **Duplicate/Parallel Data:** `asms` (`12` items) is static in `mock-data.ts` and separate from the `12` ASM user records in `initialUsers`; updating an ASM user in `/team` does not update `asms`.

---

## Section 5 – Business Rules Audit

### Confirmed Rules (Scope Baseline)
- Placement-based Scoops: **RSSM 1:1**, **BDA 3:1**, **CSO 3:1** (next-day ratio effect).
- Scoop Stones + day's game as additional earning sources.
- Performance `% = placements / own target × 100`; Regional monthly + National overall leaderboards per role (`RSSM`, `BDA`, `CSO`).
- OTP required on voucher/physical gift redemption; 10% TDS proposed before confirmation.
- Current & previous month achievement/target overwrites; BDA/CSO totals roll up automatically.

### Implemented in Code But Unconfirmed / Conflicting
1. **Scoop Value:** Code uses `SCOOPS_PER_RUPEE = 2` (`2 Scoops = ₹1` in [format.ts](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/lib/format.ts)); confirmed scope states `1:1`.
2. **Earning Rules (`rules.tsx`):** Implements mock-deck slabs (`RSSM 25/40/50 = 8K/14K/20K`, `BDA 100/125/150 = 10K/17K/25K`, `CSO 100%/110%/120%+ = 13K/20K/30K`, `RSSM Month-1 ₹10K/₹15K billing bonus`, and Month-2 billing Scoop Stones) instead of confirmed `1:1` / `3:1` placement ratios and non-billing Stones.
3. **Billing-Based Tracking:** `Overview`, `Regions`, `Reports`, `ASM Dashboard`, and `ASM Outlets` all track billed/₹8K+/unbilled outlets, whereas confirmed scope states billing is outside scope.
4. **Data Refresh Frequency:** `Uploads` & `Settings` state `Tuesday and Friday`; confirmed scope states monthly upload.
5. **Broadcasts & ASM Nudges:** Implemented in UI, but not in confirmed scope.

### Missing Confirmed Requirements
- **OTP Redemption & 10% TDS Display** (PWA scope, plus HO config/reporting for TDS).
- **Physical Gift Tracking Management** (backend tracking updates).
- **1:1 / 3:1 Placement-to-Scoop Ratio Configurator** with next-day effective date.
- **Current/Previous Month Target & Achievement Overwrite Guardrails** (locking older months).

---

## Section 6 – Client Clarification Register

| ID | Feature / Module | Exact Question | Why Clarification Is Required | Current Implementation | Impact | Status |
|---|---|---|---|---|---|---|
| **CL-01** | Scoops Conversion | Is 1 Scoop equal to **₹1 (1:1)** or **₹0.50 (2:1)**? | Directly alters all rupee liability, reward pricing, and finance reports. | `2 Scoops = ₹1` (`SCOOPS_PER_RUPEE = 2`). | High (50% liability variance). | PENDING CONFIRMATION |
| **CL-02** | Scoop Earning & Stones | Are earnings **RSSM 1:1 / BDA 3:1 / CSO 3:1** without billing, or the **mock-deck milestone & Month-1/2 billing slabs**? | Contradicts core points engine and data upload schema. | Mock-deck slabs in `rules.tsx`. | Critical (Points engine). | PENDING CONFIRMATION |
| **CL-03** | Placement Definition | What is the exact business definition of a verified "placement"? | Required for client Excel/CSV dump validation and disputes. | Generic placement counts. | High (Data ingestion). | PENDING CONFIRMATION |
| **CL-04** | Data Refresh Cadence | Is HO data uploaded **monthly** or **every Tuesday & Friday** (and via manual upload vs SFTP)? | Determines Cloud Scheduler jobs, SFTP automation, and Drop Day alerts. | Tuesday & Friday + SFTP placeholder. | High (Backend pipeline). | PENDING CONFIRMATION |
| **CL-05** | Achievement Reversals | When overwritten placement counts decrease, should already-credited Scoops be clawed back (and what if already redeemed)? | Prevents negative balances and finance discrepancies. | Manual debit only; no auto-reversal. | High (Ledger integrity). | PENDING CONFIRMATION |
| **CL-06** | Target Revisions | Do edits to current/previous month targets retroactively recalculate ranks, Stones, and Scoops? | Affects leaderboard fairness and Stone unlocks. | Season figures static; no recalc. | Medium. | PENDING CONFIRMATION |
| **CL-07** | League Tie-Breaks & ASM Leagues | What is the tie-break rule for identical achievement %, and are **ASM Leagues** (`Bade Sahab`, etc.) in scope? | Needed for deterministic ranking and ASM module scope. | Dense/array-order rank; ASM leagues implemented. | Medium. | PENDING CONFIRMATION |
| **CL-08** | Rewards Stock, Caps & Cancellations | What happens on stock-out, redemption cancellation, deactivation, and are daily/monthly redemption caps required? | Governs vendor/aggregator integration and wallet refunds. | Active/Inactive toggle; no caps/cancellations. | Medium. | PENDING CONFIRMATION |
| **CL-09** | Scoop Expiry & TDS | What is the exact Scoop expiry rule (e.g., 12 months), and is 10% TDS legally applicable on redemptions? | Required for compliance, finance invoicing, and expiry notifications. | Expiry placeholder; no TDS logic. | High (Legal/Finance). | PENDING CONFIRMATION |
| **CL-10** | Broadcasts & ASM Permissions | Are **Broadcasts**, **ASM Nudges**, and **ASM Outlets** in scope, or should ASM be strictly read-only reporting? | Determines whether 5+ UI workflows are kept or removed. | Full Broadcasts & ASM Nudges implemented. | High (Scope & RBAC). | PENDING CONFIRMATION |
| **CL-11** | Auth Flow | Is login **OTP-only** or **OTP + password**? | Determines Firebase Auth flow on PWA and Admin dashboards. | No auth implemented. | High (Auth). | PENDING CONFIRMATION |

---

## Section 7 – Mock Data Audit

### 7.1 Investigation of Pooja / Imran / Sneha / Ravi Discrepancy
- **PDF Reference Conflict:** On PDF Slide 10 (RSSM Leaderboard), `Pooja` (`152%`), `Imran` (`138%`), `Sneha` (`119%`), and `Ravi K.` (`72%`) are all shown as **RSSMs**. On PDF Slide 17 (Vikram Shah's ASM table), `Pooja M.` (`112%`, `168/150`) and `Imran S.` (`96%`, `144/150`) are **CSOs**, while `Sneha P.` (`96%`, `24/25`) and `Ravi K.` (`72%`, `18/25`) are **RSSMs**. Thus, the PDF slides themselves were inconsistent static mockups (`Pooja`, `Imran`, `Sneha` had different roles and targets/percentages across slides; only `Ravi K.` at `72%` matched).
- **Codebase Reality ([src/lib/mock-data.ts](file:///c:/Sujan/kwality%20walls/HO-dashboard/src/lib/mock-data.ts)):** `buildUsers()` generates 48 field users (`u-f-0` to `u-f-47`) using `ratio = 0.44 + ((i * 37) % 70) / 100`:
  - `u-f-0`: `Pooja Kumar` (`CSO`, ASM `Rohan Mehta`, `66/150` = `44%`)
  - `u-f-1`: `Imran Naidu` (`CSO`, ASM `Anitha Reddy`, `122/150` = `81%`)
  - `u-f-2`: `Sneha Fernandes` (`RSSM`, ASM `Sandeep Malhotra`, `12/25` = `48%`)
  - `u-f-3`: `Ravi Bose` (`BDA`, ASM `Priyanka Sahu`, `106/125` = `85%`)
  - None of `u-f-0..u-f-3` report to `Vikram Shah` (`asm-6`), and `firstNames` (length 20) wraps around so duplicate first names exist (`u-f-20` is also `Pooja`).
- **Root Cause:** The PDF slides used hand-typed illustrative numbers, while `mock-data.ts` uses a deterministic modulo generator unrelated to the PDF's per-person numbers.
- **Recommended Correction:** Keep one canonical `TeamUser` record per employee ID (`empCode`), ensure unique names/codes, and derive any leaderboard/ASM table directly from `users` in `useStore()` rather than static arrays.

### 7.2 Other Mock-Data Inconsistencies Found
1. **Outlet Count vs. User `placed` Mismatch:** `buildOutlets()` in `mock-data.ts` creates exactly `8` outlets per field user (`6` billed, `2` unbilled), whereas `user.placed` ranges from `11` to `168`.
2. **Aggregate vs. User Totals:** `regions` totals (`21,480` placements, `4,812` users, `1.86 Cr` Scoops) do not equal the sum of the `66` sample `initialUsers`.
3. **Reward Categories Mismatch:** `Overview` uses `redemptionCategories` (`Food`, `White goods`, `Amazon`, `Movies`, `Others`), while `Rewards Catalogue` & `Reports` use `REWARD_CATEGORIES` (`Merchandise`, `Vouchers`, `Experiences`, `Lifestyle`, `Electronics`).
4. **Static Arrays Outside `StoreProvider`:** `asms`, `monthlyPlacements`, `weeklyDecember`, `monthlyScoops`, `redemptionCategories`, `outletBillingByRegion`, and `stonePerformanceData` are imported directly from `mock-data.ts` instead of `useStore()`.

---

## Section 8 – Technical Audit

### Live Check Results (Executed 29 Dec 2026)
- **TypeScript (`npx tsc --noEmit`):** **Passed** (0 errors).
- **Unit Tests (`npm test`):** **Passed** (`2` files, `3` tests passed: `format.test.ts` [2], `app-routing.test.tsx` [1]).
- **Production Build (`npm run build`):** **Passed** (Client 2,553 modules + SSR/Nitro built cleanly to `.output/`).
- **ESLint (`npm run lint`):** **Failed** with **15,460 problems** (`15,451` `prettier/prettier` `Delete ␍` CRLF line-ending errors + `9` `react-refresh/only-export-components` warnings).

### Code Quality & Technical Findings
- **Unused / Dead Code:**
  - `src/shared/components/section-pending.tsx` is no longer used by any of the 16 active routes.
  - `broadcastTemplates` / `setBroadcastTemplates` in `src/lib/store.tsx` and `initialBroadcastTemplates` in `src/lib/mock-data.ts` are no longer used after the Broadcasts cleanup.
  - `src/ho/components/` and `src/shared/utils/` directories are currently empty.
  - `public/favicon.svg` is superseded by `public/assets/branding/kwality-walls-red.png`.
- **Bundle Size Warning:** Client chunk `index-*.js` exceeds `500 kB` (`~624 kB` raw / `~193 kB` gzip).
- **Test Coverage:** Only `format.ts` and `/` route matching are tested; none of the 16 page components or store mutations have unit/integration tests.
- **No Auth / Route Guards:** All HO and ASM routes are publicly accessible without login or role checks.

---

## Section 9 – Prioritized Correction Plan

| Issue ID | Priority | Dashboard | Page / Component | Problem | Recommended Solution | Dependencies | Client Confirm? |
|---|---|---|---|---|---|---|---|
| **ISS-01** | **P0** | Shared | `format.ts`, `rules.tsx`, `scoops.tsx`, `reports.tsx` | `2 Scoops = ₹1` implemented instead of confirmed `1:1`; mock-deck earning slabs conflict with `1:1`/`3:1` placement rules. | Align `SCOOPS_PER_RUPEE` and `initialRules` once client resolves `CL-01` & `CL-02`. | `CL-01`, `CL-02` | **Yes** |
| **ISS-02** | **P0** | Both | `overview`, `regions`, `scoops`, `reports`, `asm/*` | Billing-based KPIs, `Billed ₹8K+`, `Outlets` page, and billing Stones are implemented despite billing being out of confirmed scope. | Remove or feature-flag billing modules after confirming final scope. | `CL-02` | **Yes** |
| **ISS-03** | **P0** | ASM | `asm/*` (`dashboard`, `team`, `outlets`, `league`, `profile`) | ASM has Nudge actions and ASM Leagues, whereas confirmed scope limits ASM to report-viewing only. | Restrict ASM to read-only regional reports or confirm Nudge/League scope. | `CL-10`, `CL-07` | **Yes** |
| **ISS-04** | **P0** | Shared | `mock-data.ts` | `buildOutlets()` (`8` per user) contradicts `user.placed` (`11–168`), and `regions` totals don't sum from `users`. | Reconcile mock-data generators or clearly separate sample vs. national totals. | None | No |
| **ISS-05** | **P1** | HO | `broadcasts.tsx`, `uploads.tsx`, `settings.tsx` | `Broadcasts` is unconfirmed in scope; `Tuesday/Friday` vs `Monthly` refresh and SFTP vs manual upload conflict with scope. | Confirm Broadcasts & upload cadence; update UI copy/schedule accordingly. | `CL-04`, `CL-10` | **Yes** |
| **ISS-06** | **P1** | HO | `reports.tsx` | `fromDate`/`toDate` inputs do not filter regional/billing/stone tables; `Rewards` & `Stones` ignore `regionFilter`. | Wire date/region filtering or disable unsupported filters per tab. | None | No |
| **ISS-07** | **P1** | Shared | `rewards.tsx`, `overview-page.tsx` | `Overview` `redemptionCategories` (`Food`, `White goods`) do not match `REWARD_CATEGORIES` (`Vouchers`, `Merchandise`). | Unify reward categories across `Overview`, `Rewards`, and `Reports`. | None | No |
| **ISS-08** | **P2** | Repo | `.prettierrc`, `eslint.config.js` | `npm run lint` fails with 15,451 CRLF `Delete ␍` errors on Windows. | Set `"endOfLine": "auto"` in `.prettierrc` or normalize line endings. | None | No |
| **ISS-09** | **P2** | Shared | `store.tsx`, `mock-data.ts`, `section-pending.tsx` | Unused `broadcastTemplates`, `section-pending.tsx`, and empty `src/ho/components`, `src/shared/utils`. | Remove dead code and unused exports in a cleanup pass. | None | No |
| **ISS-10** | **P3** | Shared | `vite.config.ts`, `src/test/` | Main client bundle > 500 kB; only 3 unit tests exist. | Add code-splitting and Vitest component tests for critical flows. | None | No |

---

## Section 10 – Final Readiness Assessment

- **HO Admin Dashboard Readiness:** **UI Prototype Complete (10/10 pages)** — visually consistent, responsive, and interactive in-memory, **not production-ready** due to unconfirmed business rules (`CL-01`–`CL-11`), simulated uploads/broadcasts, and missing auth.
- **ASM Dashboard Readiness:** **UI Prototype Complete (6/6 pages)** — cleanly isolated in `src/asm/`, but **requires scope sign-off** (`CL-10`) because Nudges, Outlets, and ASM Leagues exceed the confirmed read-only ASM reporting role.
- **Shared Architecture Readiness:** **Good** — `StoreProvider` (`useStore()`) provides a clean single seam for swapping to React Query + Express APIs, though static arrays (`asms`, `monthlyScoops`, `stonePerformanceData`) should be moved behind the store/API layer.
- **Business-Rule Readiness:** **Blocked on Client Clarification** — 11 open items (`CL-01` to `CL-11`) must be confirmed before building the backend points engine or finalising database schemas.
- **Backend Integration Readiness:** **0% Connected** — Ready for API planning once `CL-01`–`CL-11` are signed off and Firebase Auth + Node.js/Express + Firestore are initialized.
