# Current product baseline

> Historical implementation/release record. Under DEC-170, use PROJECT_RULEBOOK.md for active rules and verify current source/runtime separately. Do not reread this entire file or append every small release here.

> **2026-10-12 publication continuation:** User authorized publication of all pending updates. See [integrated scope and live verification](PUBLICATION_2026-10-12.md). Release/data status is recorded there; earlier candidate and historical release statements remain dated evidence.

> **2026-10-12 local candidate:** Audit repairs under DEC-132 / WF-127 implement the final-BL-before-payment policy, explicit test-data classification, approval/stock correctness and recoverable saves. See [repair coverage and verification](AUDIT_REPAIRS_2026-10-12.md). These local changes are not a new live release and do not publish the pending 3D planner, ERP connector or other deferred modules.

> **2026-09-26 reading guide:** this file preserves dated product/release history. Use [Current state](handover/CURRENT_STATE.md) for today's source audit and module classifications, and [the knowledge index](README.md) for ownership. Earlier “live/current/candidate” statements describe their stated dates; latest recorded release is DEC-080/WF-074, not a fresh live check in this audit.

Published 2026-09-12: payment-reference application commit **8c2e303df7765430fb247ee57c56cd9f0ad3c331** is live at https://purchase.dvjassociates.com. Coolify deployment **4n8iiclyxsmdrk1n8ctn4zct** finished; health HTTP 200. Nineteen signed-in live checks passed, including Indian-bank label, optional BOC column/field, mobile modal heading and persistent guide. All three changed runtime assets match the committed build. Business-record, user and approval-control hashes/revision match the pre-release baseline; no live payment or receipt was created. Evidence: ignored test-output/payment-rates-live-report.json and payment-rates-live-mobile.png. DEC-027/028 and WF-021/022 are now published; this supersedes their earlier local-only release notes.

Published 2026-09-12: application commit **b9d76e0e5a5017465994ce9c0c631018fc3b504b** is live at https://purchase.dvjassociates.com. Coolify deployment **wco6vztxn3hp1ptmhqgnslsy** finished; health HTTP 200. Fifteen signed-in live checks passed for Minimal/Current, Show page guides, mascot steps, Vendor master, mobile layout and no business writes/runtime errors. Eleven published module/style/pose assets match the local committed build. Hashes of orders, payments, files, events, users, vendors, items, bases, costs and approval controls, plus workspace revision, match the pre-release baseline. No business records, roles or approval controls changed. Evidence: ignored test-output/presentation-live-report.json and presentation-live-mobile.png. DEC-026 / WF-020; this supersedes earlier unpublished/local-only status notes for the adopted theme and DEC-025 fixes.

## Current approved presentation - DEC-026 / WF-020 (2026-09-12)

The user's publication request approves production adoption of the reviewed Minimal theme, animations and persistent Farming Hub mascot guide. This supersedes earlier local-only/adoption-pending notes below for this presentation. Runtime files live in web/; the prototype remains historical test material. Default Minimal, retain Current choice and Show/Hide page guides in the fixed appearance toolbar. Keep colors/fonts/logo and reduced-motion support. Help is authored, never an AI chat, and Take me there only focuses the existing control. Live identity/data/approval logic remain authoritative; do not deploy the sample seed or test-only replay controls.


## Experimental minimal theme preview - 2026-09-12

User requested a sample theme with smoother transitions and less visible text, to test and either discard or later integrate. **Experiment built; final theme is PROPOSED, not approved or live.** See [prototype instructions](../prototypes/minimal-theme/README.md), DEC-020 and the current browser report. Production application source and normal generated build remain unchanged.

Local preview: http://127.0.0.1:8137/#/orders. Current/Minimal comparison uses the same isolated illustrative records, with optional page guides, expandable timeline/additional actions, lighter visual hierarchy and 280ms page/240ms dialog transitions, 220ms disclosure reveals and a Replay animation control. Reduced motion is respected; financial/approval/readiness logic and safety disclosures remain. The prototype can be discarded without production rollback.


## Pipeline sorting live publication and requested test batch - 2026-09-12

Application commit **db6978cc249c7d8b039c34cdbceee4bedc7daea0** is live at https://purchase.dvjassociates.com through Coolify deployment **6fwkw5g3hzfiqxrq1bqry7me** (finished; application running:healthy). This publishes DEC-019 / WF-018 / UX-12. Earlier local-only statements for sorting are superseded by this record. Existing domain, runtime configuration and persistent volume retained.

The user explicitly requested ten test records across many suppliers on the published build. Created **TEST-SORT-001 through TEST-SORT-010** through authenticated Admin CREATE_ORDER commands in the live pipeline, across ten existing eligible supplier records. All are clearly labelled synthetic TEST DRAFTS, with varied quantities/prices, unsubmitted/unapproved and no PI, payment authorization, shipments or documents. The batch uses ordinary automatic serial allocation; deleting these drafts later will leave their serials unused under B-18. Test drafts are owned by the creating administrator and remain editable by scoped Purchase Managers.

This was an explicit one-time data action, not automatic build/startup seeding. The private local provisioning runner checks batch-number/notes identity, prevalidates draft payloads through the domain, uses current optimistic revisions and avoids duplicates on retry. Normal clean initialization remains unchanged; no private database or test artifact is included in the image/Git.

**8 batch verification checks passed:** exactly ten identified drafts/ten suppliers; no approvals/operations; distinct automatic serials; pre-existing order records unchanged; payments/users/approval controls unchanged; original audit prefix retained; new creations auditable. **16 live browser checks passed:** HTTPS/source match, controls, all ten visible through TEST-SORT- search, numeric serial ascending/descending, alphabetical supplier sorting, exact supplier and stage filtering, mobile fit, reset, no browser-write requests or runtime errors. Browser verification was read-only after the separately authorized creation batch; administrator logged out.

Release tests: 52 sorting browser checks, 31 bulk regression checks, native startup test and review build passed. Ignored artifacts: test-output/live-pipeline-test-batch-report.json and test-output/pipeline-sort-live-report.json. Screenshot: D:/CodexTestTemp/FarmingHub/pipeline-sort-live-test-orders.png. To find the live batch, search TEST-SORT- in Order pipeline.


## PO pipeline sorting source update - 2026-09-12

DEC-019 / WF-018 adds exact supplier filtering, clickable ascending/descending S.No./Purchase order/Supplier headers, matching Sort orders dropdown and Reset view. Supplier names accompany codes; search includes codes. Sorting applies before pagination and carries through board lanes and full filtered CSV export; Supplier name is appended to CSV. Original ordering remains default. All records/serials/permissions are preserved; selection clears on filter/sort changes.

52 server/review sorting checks, 31 bulk regression checks, native startup and review build passed. This is local source, not yet published. No live orders or approval settings changed.


## Approval controls live publication - 2026-09-12

Application commit **36a0198304ec3c1f723f9fcb4aabe0376b2018f8** deployed to https://purchase.dvjassociates.com through Coolify deployment **evhfg1nzclwtzvfdlfsedofd** (finished; application running:healthy). This publishes DEC-018 / WF-017 / B-20. Earlier local-source/unpublished notes for these controls are superseded by this publication record. Domain, runtime configuration and persistent data volume retained; no schema migration or live role/policy rewrite.

**15 live checks passed:** HTTPS health, exact served app/domain source, Admin entry, all 13 stages, current-policy role selections, fixed Admin/Viewer restriction, required reason, confirmation/persistence guidance, selecting Manager artwork coverage, restore-form behavior, mobile fit, cancellation preserving controls, no business/settings/user/file writes and no browser runtime errors. Administrator logged out. The verification only edited and canceled a draft form; no live approval relaxation was saved.

Use Users & settings > Manage approval controls, select role permissions, provide a reason, confirm and save. Changes stay active until edited/restored; Admin retains access. Release validation also passed 115 native tests, 29 server/review controls browser checks and 55 full-flow checks covering three configured Manager-only purchases through port arrival and SETTLED with zero balance. These synthetic workflow transactions were isolated, not live business activity.

Ignored live report: test-output/approval-controls-live-report.json. Local mobile evidence: D:/CodexTestTemp/FarmingHub/approval-controls-live-mobile.png.


## Approval controls source update - 2026-09-12

Implemented DEC-018 / WF-017: ADMIN > Users & settings > Manage approval controls. All 13 approval/correction/authorization stages have role checkboxes, permanent Admin access, required reason/confirmation, manual Restore standard roles and before/after history. Standard permissions remain active until an administrator saves a change. No automatic expiry. New workspace approvalControls metadata is additive; no schema migration, account-role rewrite or historical-approval edit.

The earlier Manager-only blocker below remains true under standard roles. With configured Manager artwork coverage, three isolated Manager-only workflows now reach PORT_ARRIVED and SETTLED with zero balances. See [current test report](WORKFLOW_BROWSER_TEST_REPORT.md). This is local source, not a live publication claim; live permissions have not been relaxed.


## Verified single-role limitation - 2026-09-12

Purchase Manager alone cannot complete a fresh PO lifecycle under B-19: artwork approval requires Product Manager/Admin. Three isolated browser scenarios stopped at this gate after PO issue and PI approval (39 checks); production/shipping/settlement were not reached. See [Manager-only test report](WORKFLOW_BROWSER_TEST_REPORT.md). This records existing behavior, not a permission change or new release.


## Admin/order release live publication - 2026-09-12

Application commit **cc08c5de04bf3ccc1e6ed1a065cebee95039c4b7** is live at https://purchase.dvjassociates.com through Coolify deployment **iofjlpttbwbeibjdbyxb698s** (finished; application running:healthy). This publishes DEC-016/017 and WF-015/016: admin bulk deletion/restoration, permanent independent serial numbers and withdrawal of the September Executive approval delegation. Existing administrator role editing remains available. This record supersedes earlier source-only/pending-publication statements for these features.

**19 live checks passed**, including HTTPS health, exact served app/domain/shipping source, serial initialization audit, serial column, Deleted orders, required deletion reason/confirmation, mobile layout, role editor and absence of the September notice. Exact deployed policy rejects the withdrawn Executive approval powers; this policy check used live profiles plus an in-memory scoped test profile, not a live Executive login. No business or role writes and no browser runtime errors occurred during verification; the deletion dialog was canceled and the administrator logged out.

All original orders and prior audit entries were retained. One concurrent user evidence upload/technical confirmation was reconciled against its audit events separately from the serial migration; original order content, payments, users and pre-existing file metadata otherwise matched the predeployment fingerprints. Serial migration is idempotent and creates a pre-initialization SQLite backup beside the database before updating metadata. No live order was deleted, restored or approved by deployment verification.

Release validation also passed **110 native tests**, **31 bulk-order browser checks**, **13 approval-role browser checks** and **37 full-workflow browser checks**. Ignored local live evidence: test-output/admin-release-live-report.json and test-output/admin-release-concurrent-check.json. Historical workflow completion reports remain separate from this deployment.


**Admin/order source update, 2026-09-12 (DEC-016/017; WF-015/016):** ADMIN can select POs across pages, delete with a reason/confirmation, review Deleted orders, and restore with original workflow/serial/number. Deleted POs leave operations but retain scope-authorized read-only details, documents, payments and balances; no write-off/cancellation/purge. Automatic S.No. is separate from existing PO numbers, assigned once and never reused. Legacy initialization takes a pre-migration SQLite backup and appends audit.

The September Executive approval delegation is withdrawn in source. Purchase Manager/Admin and Product Manager/Admin approvals resume without date rules; historical approvals remain. User-role editing continues. This update awaits the publication record; no live PO deletion or user-role change is part of deployment.

## Role-editing live publication - 2026-09-12

Application commit **dd8656cb02c7ea47aa45eb29143270095aa21e87** deployed from main to https://purchase.dvjassociates.com via Coolify deployment **heiuia7nadcjjtlvrxiaktdc** (finished; running:healthy). This publishes DEC-015 / WF-014 administrator role editing. Existing domain, persistent data volume and application configuration retained.

**12 live checks passed:** HTTPS health, exact served app/domain source, administrator settings, self-role protection, current role/five supported choices, Purchase Manager selection, required reason, mobile layout, cancellation preserving the original role, no role/business writes and no browser runtime errors. Administrator logged out after checking. No live role or PO was changed. Actual promotion/demotion and existing-session enforcement were already tested in the isolated suite (108 native tests, 11 browser checks).

Use Users & settings > Change role on another user's row. Earlier local-only/unpublished role-editing notes below are superseded by this deployment. Bulk deletion/serial-number work is not included. Ignored verification artifact: test-output/role-editing-live-report.json.


**Role editing source update, 2026-09-12 (DEC-015 / WF-014):** administrators can change another user's role from Users & settings. Existing ID, password, scopes and owned orders are retained. Server requests use the current role immediately, with auditable reason and optimistic revision protection. Acting administrators cannot change their own role. Server and standalone UI promotion/demotion/mobile checks passed; isolated API tests verify existing-session enforcement. Local source only, not a publication claim.

## Live publication - 2026-09-12

Published application commit **64e67648cdc1adc315f2b20c8c5d68bdc546db45** from main to https://purchase.dvjassociates.com through Coolify deployment **e7p6hs4p1eatsbhp3mvg71ql** (finished; application running:healthy). This publishes DEC-013/WF-012 multiple attachments with 50 MB per file and DEC-014/WF-013 temporary purchase/product approval delegation. The existing domain, Docker configuration and persistent data volume were retained; no migration or role rewrite.

Live verification passed 11 checks: HTTPS health, exact served app/domain source, administrator login/bootstrap, deadline notice, executive eligibility across all delegated actions using live profiles and the exact deployed policy, October 1 IST expiry, multiple-file/50 MB form, mobile notice fit, no runtime errors and no business-write requests. Logout completed. This was read-only verification: no live executive password login or approval transaction was performed. Full Executive-only transactions were already verified in the isolated browser workflow. Earlier local-only statements below are superseded by this publication record.

Ignored local verification report: test-output/september-release-live-report.json. Application expiry remains **1 October 2026 00:00 IST**; completed approvals remain valid.


**Temporary approvals source update, 2026-09-12 (DEC-014 / WF-013):** active scoped Purchase Executives may make Purchase Manager and Product Manager approvals, including their own submissions, through 30 September 2026, 11:59 pm IST. Normal approval roles resume at 1 October 00:00 IST automatically. PO issue/return/amendment, PI, payment authorization/correction, order artwork, technical approval/rejection, brand delta and brand artwork use an explicit command allowlist. Roles and ordinary editing/administration rights remain unchanged. Readiness/evidence/financial checks and immutable history remain. A shared notice displays expiry; delegated audit events identify the executive and DEC-014. No schema migration. This is local source; the last confirmed live release remains the publication record below.

Approval handoffs in older workflow summaries and test reports remain historical. During the exception the executive can perform those approval steps; normal handoffs resume after expiry.

**Browser verification, 2026-09-12:** three complete purchase scenarios plus a dedicated Purchase Executive scenario passed against isolated native-server databases. All four reached port arrival and settled balances, including multiple attachments and partial shipments. No application changes were required. See [Workflow browser test report](WORKFLOW_BROWSER_TEST_REPORT.md) for coverage, role handoffs, evidence and limits. These results concern current local source, not a new deployment.

**Multiple-upload source update, 2026-09-12 (DEC-013 / WF-012):** evidence forms accept multiple files per submission, up to 50 MB (52,428,800 bytes) each. Supplier responses, PI, artwork, payments, QC, shipping evidence and existing PLM/complaint collections preserve every selected file. Uploads validate first, run sequentially with progress and support retry without re-uploading completed files in the same form. Business workflow advances only after the complete selection succeeds. Existing single-file records/clients remain compatible; no SQL migration. 102 native tests and isolated browser checks passed. This source update is not yet a live-deployment claim; the publication record below refers to the preceding user-access release.

**Published 2026-09-12:** user-access application commit `8a96a27` is live at https://purchase.dvjassociates.com. Coolify deployment `wawt555szxwx5ukuprnayjbe` finished successfully. HTTPS health, exact served app/domain source, administrator login, account metadata loading, Create user form with five roles, 390px mobile layout and logout passed live checks with no browser errors. Verification created no live accounts. Existing deployment settings and persistent data volume were retained. The local-only status in the initial update below is superseded by this publication record.

**User-access update, 2026-09-12 (DEC-012 / WF-011):** the working source now includes ADMIN-only web account creation and safe account metadata listing. The pages, permissions and API tables below reflect this change. Native tests: **97 passed, 0 failed**. Isolated Chrome checks passed for creation, confirmation/duplicate failures, mobile dialog, new-user login, non-admin visibility and standalone review. The earlier 94-test documentation-only verification below is preserved as history. Deployment details below describe the preceding deployment, not proof this update is live. TD-19's lack of bundled add-user scripts is mitigated by the web form; backup/recovery debt remains. No schema change.

Captured 2026-09-12. Active product version `0.6.1-alpha.16`, state schema7, runtime/source baseline `ced3d3b`. This documentation pass changes no application behaviour. Current preservation/change-control policy is confirmed by the user's master instruction; historical pilot implementation is not blanket management acceptance.

## Deployment and verification baseline

- Repository: https://github.com/anandsniper-alt/farminghub-purchase-management, branch `main`.
- Live application established in the preceding deployment task: https://purchase.dvjassociates.com, Coolify project `PURCHASE`, environment `production`, app `farminghub-purchase-management`. DNS resolved to the deployment server; HTTPS redirect, valid certificate, six startup modules, admin sign-in/bootstrap/logout and secure cookies were verified in that task.
- Root Dockerfile: Node24 Debian slim, unprivileged node user, internal port8000, health `/api/health`, persistent Docker volume at `/app/data`. Runtime `FH_ORIGIN` is the HTTPS domain and Secure cookies are enabled. Source Git push does not automatically deploy; Coolify auto-deploy was disabled during setup.
- Local startup: `node --env-file=.env server/index.mjs`, normally127.0.0.1:8000. `npm start` lacks explicit `.env` loading, and PowerShell `npm.ps1` was blocked on this workstation. No package install is required for the app.
- Native suite: 94 tests passed in the deployment task; this pass re-runs the suite and records its result in the verification section below. Historical 93/99/145 test counts refer to different source/runtime evidence, not today's certification. Browser harnesses need Python/Playwright/Chromium and contain legacy environment assumptions.
- Deployment succeeded; management UAT, recovery testing, security certification and ERP/VMS integration are not thereby complete. See [deployment operations](COOLIFY_DEPLOYMENT.md) and [administration](ADMINISTRATION.md).

## Product and data boundaries

Native HTTP + SQLite with vanilla HTML-string JS views. Single authenticated workspace, optimistic revision concurrency, cookie/CSRF auth, role/scope controls, protected evidence and append-only audit records. Browser clean-review mode is independent localStorage/IndexedDB with role switching, not a production client authentication mode.

Fresh clean seed inspected at fixed date2026-09-12:37 vendors (23 active/14 inactive per supplied master record),129 Base Items,387 ERP Items,106 supplier price entries,98 freight rows,7 exact routes,22 categories,5 PLM templates,6 payment methods,4 ports. Five review profiles exist in clean review; server replaces them with its single configured admin on first initialization. Orders/payments/shipments/complaints are empty initially. Existing database contents were not read or reset during documentation.

Active brands generated per base: GJ/KD/TT; two other seed brands are inactive. BD1 and BD2 have no supplier mapping and cannot be selected for supplier PO planning. Route transit days are1-day placeholders; manual planning TAT is required. Seed counts are not live transactional counts and may differ after legitimate user edits.

## Pages, navigation and reusable components

| Hash route / view | Current functionality and layout |
|---|---|
| `#/overview` | Scope cards, KPI cards, pipeline/task/risk summaries in shared panel grids. Only LAE Import operates. |
| `#/orders` | Order pipeline, substring search, stage filter, table/board toggle,12-row table pagination, filtered CSV export, new PO modal, stable S.No., admin bulk delete and Deleted orders/restore. |
| `#/order/:id` | Order detail summary, workflow timeline and next-action card, commercial/payment/production/shipment/document/history areas, revision printing and controlled actions. |
| `#/tasks` | Due/overdue follow-ups and risk flags; add/complete follow-up with communication details and delay reasons. |
| `#/payments` | Remittance register, supplier realization, original-order settlement, recording/void/correction actions. No bank transfer initiation. |
| `#/shipments` | Container tracking, Weekly freight rates, Freight trends tabs; Ref-based tracking import, rate import, milestone/detail controls. |
| `#/documents` | QC & documents index and linked evidence/downloads; not a complete standalone document management system. |
| `#/vendors` | Vendor master references, commercial defaults/status, manager editing and executive correction requests. Local records, no live sync. |
| `#/items` | Base Item Master, ERP Item Codes, LAE categories and Import history tabs, shared search/category filtering and explicit references. |
| `#/prices` | Supplier price lists by supplier/base/currency, effective dates, revisions and warnings. |
| `#/plm` | Product register, templates, brand variants, approval queue; category/template-driven controls. |
| `#/product/:id` | Base product detail, specifications, successor lineage, brand deltas/artwork, complaint counts/history/supporting files. |
| `#/settings` | ADMIN creates users with email/password, existing role and divisions, sees account email/sign-in status, and manages scopes/settings. Role editing for other users is available (DEC-015). No web password reset, identity editing or deactivation. |
| `#/versions` | In-app version/edit history; some content is static and stale compared with current deployment. |
| `#/roadmap` / fallback | Planned expansion; not an implemented Sales/ERP module. |
| Login (no dedicated hash) | Shared branded two-panel login, email/password, validation message; shown when bootstrap cannot load authenticated state. |

Sidebar groups: Workspace; LAE Import; Libraries; bottom administration/version links. Branding, components and responsive conventions are in [BRAND_RULEBOOK.md](BRAND_RULEBOOK.md). Reusable helper and event inventories are in [PROJECT_LEARNINGS.md](PROJECT_LEARNINGS.md).

## Current workflows

1. **PO:** select eligible supplier -> Base Item and brand quantities -> terms/currency/manual planning/route -> draft -> submit -> manager issue snapshot. Missing approved PLM warns; invalid selection of an existing approved revision blocks. Amendments require reason/manager approval, preserve old snapshots and re-confirm current commercial inputs.
2. **LAE Import commercial and production milestones.** After supplier PO acknowledgement and PI verification, follow this sequence: PI approved → initial payment under the agreed terms → supplier artwork confirmation → technical specification confirmation → production lead time confirmed → production window → sample completion and approval → bulk production → bulk QC pass → production completion. For credit terms with no advance, proceed from PI approval to artwork. Record each confirmation against the current PO revision.
3. **Shipping:** allocate remaining PO units -> book with active forwarder/unique Ref -> release container after production complete -> record inland tracking/CI/PL -> actual loaded-on-vessel with gates -> final BL -> shipment insurance -> actual destination-port arrival. Partial quantities stay open; full port arrival closes follow-ups/operations only. Cancellation is pre-departure without shipment payment allocations; short-close requires manager/reason and no unresolved active shipments.
4. **Payments:** current milestone authorization -> actual bank remittance report/evidence -> exact same-supplier allocations -> supplier realization acknowledgement -> residual/excess stays with original PO. Initial-payment shortcut has separate observed authorization semantics (EX-02). Voiding records preserves history and never reverses a bank transaction.
5. **PLM:** create supplier-linked base/template -> pending spec -> Product Manager approve/reject; significant model changes use linked successor. Brand delta/artwork approvals remain separate from technical revisions; approved PO snapshots do not change. Complaints attach to ERP Item and roll up to base.
6. **Imports:** XLSX/CSV -> parse/normalize -> preview warnings/errors -> explicit all-valid batch commit with source evidence and audit. Item import creates unmapped items until explicit operational mapping. Forwarder Ref import updates reporting/estimates but cannot perform guarded physical closure. Freight corrections append snapshots.
7. **Administration:** ADMIN opens Users & settings → Create user → enters identity, credentials, role and divisions → submits → new user signs in. Account/profile/audit creation is atomic; the local CLI remains available. ADMIN assigns scopes; policy changes are logged except explicitly excluded scope assignment business events. Consistent database backup uses SQLite `VACUUM INTO` and restores to a separate directory. See WF-011.

Calculation authority: CAL-01..CAL-15 in [learnings](PROJECT_LEARNINGS.md), implemented in shared domain/shipping functions. Do not invent tax, inventory, score or landed-cost calculations where none exist.

## Permissions baseline

| Actor | Implemented authority |
|---|---|
| ADMIN | Scope bypass; purchase/product approvals, settings/scopes, user creation, role editing for other users and account metadata list. |
| MANAGER | Scoped purchase create/edit/approve, authorize/void payments, master/category/route management, cancellations/short closure. Not automatically Product Manager. |
| EXECUTIVE | Scoped create; assigned-order edits and operational actions; correction requests. No general purchase/product approval delegation; DEC-017 withdraws B-15/DEC-014. Initial payment shortcut remains a separate exception. |
| PRODUCT_MANAGER | Scoped specification/artwork/template approvals and selected PLM edits/uploads; no automatic purchase-manager permission or generic PO creation. |
| VIEWER | Scoped read; business writes/uploads blocked. |

Only LAE_IMPORT transaction workflows are implemented. Existing scope values also include LAE_DOMESTIC, UTILITY_DOMESTIC and IMPLEMENTS_DOMESTIC. UI visibility is not the security boundary: domain and server enforcement must match.

## API contracts

| Method / path | Contract |
|---|---|
| GET `/api/health` | Public `{status,version,storage}`. |
| POST `/api/login` | `{email,password}` + valid Origin -> HttpOnly session cookie and `{user}`. |
| GET `/api/bootstrap` | Session -> `{state,user,csrf}`. |
| GET `/api/users` | ADMIN session -> `{users}` containing safe profile/email/active/hasAccount metadata, no credentials. |
| POST `/api/users` | ADMIN session/Origin/CSRF + `{name,email,password,role,scopes,expectedRevision}` -> 201 `{user,users,state}`. Atomic profile/account/audit creation; 400 invalid / 409 duplicate or stale. |
| POST `/api/commands` | Session/Origin/CSRF + `{type,payload,expectedRevision}` -> `{state,result}`. |
| POST `/api/files` | Session/Origin/CSRF + name/base64/orderIds/expectedRevision -> `{id,state}`. One file per request, <=50 MiB decoded bytes; upload JSON limit = `ceil(MAX_UPLOAD_BYTES / 3) * 4 + 1 MiB`. Other API bodies remain 12 MiB. UI sends several files sequentially, then one command with `fileIds`. |
| GET `/api/files/:id` | Authorized scoped download; Content-Disposition attachment, mapped MIME, no-store. |
| POST `/api/logout` | Session/Origin/CSRF -> `{ok:true}` and expired cookie. |

API errors use `{error}`; writes require exact allowed origin; the static server has an explicit allowlist for root, app/style/JSZip, shared dependencies, import template and logo. No generic filesystem serving or public registration endpoint exists.

## Completed, partial and deferred

**Implemented and exercised by native tests:** master seed, PO/PI gates, missing-PLM warning, immutable issued history, payment allocation/FX, production/sample/QC gates, partial shipments/BL/insurance/arrival, PLM revisions/templates, prices, complaints, imports, scoping/auth/storage and startup module delivery.

**Partial/pilot:** whole-workspace JSON persistence, local user admin, cost entries (no cost-allocation engine), template-driven specifications, local vendor master, complaint capture without resolution, browser backup/review behaviour, transport/data validation and deployment/recovery operations. Automated tests do not constitute management acceptance.

**Deferred or disconnected:** live VMS/ERP identity/vendor sync, accounting posting, bank execution, warehouse/stock/GRN, GST/margin/landed-cost/cost-per-USD, Sales monthly planning/forecasts/CBM/consolidation, legacy order import, other division workflows, vendor performance scoring, same-supplier cross-PO shipment loading, live carrier/email/WhatsApp integrations. Existing plans are context, not authorization to build them now.

## Known problems and consistency debt

The following are observed risks or candidates for investigation, not approved fixes. Source references are precise symbols; no application edits were made for this pass.

| ID | Finding / impact | Source / candidate next step |
|---|---|---|
| TD-01 | UI base-based production reference differs from domain item-based reference (fallback0 vs30); can show a different override requirement. | `productionReferenceForDraft` vs `productionReferenceDaysForOrderInput`; agree one contract before extraction. |
| TD-02 | `orderStatus`, timeline and next-action logic are separate; board omits several current statuses (acknowledgement, PI review, technical/artwork/payment/lead time), so filtered table orders can disappear in board. | `ordersView`, `orderActions`, domain `orderStatus`; add coverage for every derived status before changing grouping. |
| TD-03 | Multiple theme layers/inline colours and later root overrides undermine breakpoint intent; sidebar overflow is hidden and may clip on short screens. | `web/styles.css`; computed-style/mobile QA needed before scoped correction. |
| TD-04 | Price-list currency and invoice currency can differ without a conversion step; draft/amendment paths use inconsistent lookup currency. | `CREATE_ORDER`, `EDIT_DRAFT`, `dLines`, `priceVarianceForLine`, `basePriceHint`; financial policy decision required. |
| TD-05 | New future-effective price immediately supersedes earlier APPROVED entries, leaving no eligible current price until effective date. | `SAVE_PRICE_LIST`/`currentApprovedPrice`; define future-effective history semantics. |
| TD-06 | Initial-payment action auto-authorizes for eligible editor, unlike generic manager authorization; INR-rate checks differ. | `COMPLETE_INITIAL_PAYMENT` vs `AUTHORIZE_PAYMENT`/`RECORD_PAYMENT`; role/finance decision required (EX-02). |
| TD-07 | Scope serializer leaves some top-level collections unfiltered (e.g. price/freight/complaint/template-related data); tracking batch checks global create but updates matched orders without each-order `dFindOrder` edit check. | `scopedState`, `COMMIT_TRACKING_IMPORT`; do not extend multi-division/user rollout until scoped-data and import authority are reviewed. |
| TD-08 | `SAVE_ITEM` accepts supplied brandDeltaStatus and `SAVE_VENDOR` normalizes composite identity after its original-code check. Potential approval/identity bypass boundaries need targeted review. | Domain command branches; not asserted as an exploit reproduced during this pass. |
| TD-09 | Legacy pre-dispatch QC and BL-draft commands persist, but are not current dispatch gates; old docs still say mandatory. | `RECORD_QC`, `RECORD_BL_DRAFT`, `DISPATCH_SHIPMENT`; history marked superseded in WF-003/004. |
| TD-10 | Whole-state storage and synchronous crypto/SQLite may block event loop and create large writes. No versioned SQL migrations or proven multi-instance strategy. | `Store`, native server; maintain one instance and design migration explicitly. |
| TD-11 | Bootstrap errors all render login; no server refresh/polling, expired-session recovery policy or explicit unsaved-dialog protection. Shared command guard begins after some uploads. | `start`, `command`, `upload`, `onSubmit`, `closeModal`; UX consistency work needs bounded scope. |
| TD-12 | Historical docs/version UI say "not deployed", "PLM future", old pre-vessel gates, old test counts or no masters. Server startup message incorrectly claims no suppliers/items/rates preloaded. | `VERSION_HISTORY`, `REQUIREMENTS_COVERAGE`, `DECISIONS_FOR_REVIEW`, `INTEGRATION_BOUNDARIES`, `versionsView`, server startup; use this dated baseline/addenda. |
| TD-13 | Seed numeric conversion (`majorToMinor`), UI previews, shared money functions, date parsers and table limits are duplicated or differ. | final-master-data/domain/shipping/app; consolidate with representative parity tests, not a blanket refactor. |
| TD-14 | Generic file picker omits CSV; browser backup uses IndexedDB file retrieval, not authenticated server file downloads; XML parser uses cached values rather than recalculating formulas. | `fileField`, `backup`, `getFile`, `readSheetWorkbook`; server backup must use CLI snapshot. |
| TD-15 | Printed missing-PLM content says "No approved specification"; exact amber warning is not reproduced by `printPO` even though issued snapshot retains `plmWarnings`. | `dSnapshot` vs `printPO`; review document semantics without rewriting issued data. |
| TD-16 | Current production window remains after payment void/revised commercial state; preserved baseline may not equal current readiness. | `dRefreshProductionWindow`, `VOID_PAYMENT`, `APPROVE_AMENDMENT`; deliberate workflow decision before recomputing dates. |
| TD-17 | Freight booked value compares against one per-container benchmark without a number-of-containers field; route/container string normalization and parsed shipping dates differ across input paths. | shipping helpers/booking form/import; clarify units before aggregate freight work. |
| TD-18 | `SAVE_SPEC` structured required checks run only when structured values exist; free-text-only revision is allowed. Template edits can affect interpretation of prior field projections. | `SAVE_SPEC`, template projection helpers; do not claim immutable template schema snapshots. |
| TD-19 | Runtime Docker image copies app folders, not administration scripts, so in-container add-user/backup commands from local docs are unavailable by default. Persistent storage exists; scheduled backups/recovery are not configured/verified. | Dockerfile vs `docs/ADMINISTRATION.md`; operations follow-up needed. |
| TD-20 | Root review HTML aliases and recovered edit-register rows are not uniformly current; CSV SW-0033 has a different column shape. Archives are evidence, not authoritative current executable output. | build script, `SOFTWARE_EDIT_LOG.csv`, bundled workbooks/HTML; preserve raw records, annotate corrections. |
| TD-21 | Vendor master renderer calls `key()` without importing/defining it in the browser module. An isolated function execution reproduced `ReferenceError: key is not defined` with a vendor present. Standalone concatenation can mask this by sharing the domain declaration. | `vendorsView` and the imports in `web/app.mjs`; a server-mode UI regression test and small named-import fix are candidates for the next task. No runtime change made during this documentation pass. |

Prioritize security/scoping and finance discrepancies before widening access; then reconcile workflow/status display and responsive behaviour. These are recommendations, not an approved development order. No critical exploit or production data corruption was verified that required an immediate application rewrite during this documentation task.

## Verification and scope of the learning pass

Reviewed active source entry points, shared domain command branches/helpers, storage/API, UI views/forms/events/import/export/print, CSS layers, scripts, native tests and browser harness patterns; mapped the separate VMS reference stack. Reviewed README, changelog, version/edit/requirements/theme/import/admin/integration/test records, supplied brand PDF, runtime seed output and archived bundle history. Source workbook-derived counts were checked against executable seed; source Excel binaries were not re-imported or edited. No current private database data or credential values were copied into memory documents.

History available on main: `ebd0973` old review HTML, `7507416` current source/startup fix, `ced3d3b` deployment config. Bundled v0.3.0 archive includes `cb62aea` integrated PLM, `a2daf48` Shipping and `362cf96` release evidence. Later pre-upload changes are reconstructed from dated release records, not fictional Git commits. Dates are source dates; undated historical rationale/approval remains explicitly unknown.

Validation on 2026-09-12: `node --test tests/*.test.mjs` completed with **94 passed, 0 failed**. The command/status/term inventory below was generated directly from the current exports/source. Calculation examples were checked against the shared helpers; local Markdown targets were validated. Isolated Vendor master rendering reproduced TD-21. Browser checks from the deployment task remain prior evidence, not a newly performed comprehensive UI audit. No app build or redeployment is necessary for these Markdown changes.


## Source inventory appendix

Generated from current source on 2026-09-12; update alongside changed constants/commands. Lists identify implementation, not expanded approval.

### Command surface

`CREATE_ORDER`, `EDIT_DRAFT`, `SUBMIT_ORDER`, `RETURN_ORDER`, `APPROVE_ORDER`, `PROPOSE_AMENDMENT`, `APPROVE_AMENDMENT`, `CONFIRM_SUPPLIER`, `RECORD_PI`, `VERIFY_PI`, `APPROVE_PI`, `CONFIRM_TECHNICAL`, `COMPLETE_INITIAL_PAYMENT`, `AUTHORIZE_PAYMENT`, `RECORD_PAYMENT`, `ACKNOWLEDGE_PAYMENT`, `VOID_PAYMENT`, `RECORD_PREPRODUCTION_SAMPLE`, `APPROVE_PREPRODUCTION_SAMPLE`, `START_PRODUCTION`, `UPDATE_COMMITMENT`, `RECORD_BULK_QC`, `COMPLETE_PRODUCTION`, `SUBMIT_ARTWORK`, `APPROVE_ARTWORK`, `CONFIRM_ARTWORK`, `ADD_FOLLOWUP`, `COMPLETE_FOLLOWUP`, `ADD_NOTE`, `ADD_SHIPMENT`, `BOOK_CONTAINER`, `RELEASE_CONTAINER`, `UPDATE_SHIPMENT`, `UPDATE_TRACKING_MILESTONE`, `RECORD_BL_DRAFT`, `RECORD_INSURANCE`, `RECORD_QC`, `DISPATCH_SHIPMENT`, `RECORD_BL`, `ARRIVE_SHIPMENT`, `COMMIT_TRACKING_IMPORT`, `COMMIT_FREIGHT_RATE_IMPORT`, `CANCEL_SHIPMENT`, `SHORT_CLOSE_ORDER`, `ATTACH_DOCUMENT`, `ADD_COST`, `CREATE_BASE`, `SAVE_BASE_META`, `CREATE_SUCCESSOR`, `SAVE_SPEC`, `APPROVE_SPEC`, `REJECT_SPEC`, `SAVE_TEMPLATE_FIELD`, `SAVE_BRAND_DELTA`, `APPROVE_BRAND_DELTA`, `SUBMIT_BRAND_ARTWORK`, `APPROVE_BRAND_ARTWORK`, `SAVE_PRICE_LIST`, `SAVE_ITEM`, `ADD_COMPLAINT`, `SAVE_VENDOR`, `REQUEST_VENDOR_UPDATE`, `SAVE_SCOPES`, `SAVE_SETTINGS`, `ADD_CATEGORY`, `SAVE_ROUTE`, `COMMIT_IMPORT`

### Operational status labels

| Stored/derived key | User label |
|---|---|
| `DRAFT` | Draft |
| `PENDING_APPROVAL` | Awaiting PO approval |
| `AWAITING_ACK` | Supplier PO acknowledgement |
| `AWAITING_PI` | Awaiting PI |
| `PI_REVIEW` | PI verification / approval |
| `AWAITING_SPEC_CONFIRM` | Technical confirmation |
| `AWAITING_ARTWORK_CONFIRM` | Artwork confirmation |
| `AWAITING_PAYMENT` | Payment |
| `PRODUCTION_LEAD_TIME` | Production lead time |
| `SAMPLE_REQUIRED` | Pre-production sample required |
| `READY_FOR_PRODUCTION` | Ready for bulk production |
| `IN_PRODUCTION` | In production |
| `READY_TO_SHIP` | Ready to ship |
| `IN_TRANSIT` | In transit |
| `PARTIAL_ARRIVAL` | Partially arrived |
| `PORT_ARRIVED` | Port arrived |
| `SHORT_CLOSED` | Short-closed |

### Visible stage order

1. `PO_CREATED` ? PO created
2. `PO_SUBMITTED` ? Submitted for approval
3. `PO` ? PO approved & issued
4. `CONFIRM` ? Supplier PO acknowledgement
5. `PI_RECEIVED` ? PI received
6. `PI` ? PI approved
7. `SPEC_CONFIRM` ? Technical specification confirmation
8. `ARTWORK` ? Artwork confirmation
9. `PAYMENT` ? Payment complete
10. `LEAD_TIME` ? Production lead time
11. `SAMPLE_DONE` ? Pre-production sample completed
12. `SAMPLE` ? Pre-production sample approved
13. `PRODUCTION` ? Bulk production start
14. `BULK_QC` ? Bulk production QC
15. `READY` ? Production completion
16. `BOOKING` ? Container booking
17. `RELEASE` ? Container release
18. `INLAND` ? China inland tracking
19. `DOCS` ? Shipping docs (CI + PL)
20. `VESSEL` ? Loaded on vessel
21. `BL` ? Final BL / verification
22. `INSURANCE` ? Insurance completed
23. `TRANSIT` ? In transit
24. `PORT` ? India port arrival

### Commercial configuration

| Term ID | Display name | Percent / trigger / calendar days |
|---|---|---|
| `30-70` | 30% Advance - 70% Against Telex BL | 30% / PI / 0; 70% / BL / 0 |
| `30-70-bl60` | 30% Advance - 70% Before 60 Days From Loading BL | 30% / PI / 0; 70% / BL / 60 |
| `30-70-bl120` | 30% Advance - 70% Before 120 Days From Loading BL | 30% / PI / 0; 70% / BL / 120 |
| `10-20-70-bl120` | 10% Advance For Order Confirmation, 20% Before Shipment, 70% Before 120 Days From Loading BL | 10% / PI / 0; 20% / SHIPMENT / 0; 70% / BL / 120 |
| `20-80-bl120` | 20% Advance - 80% Before 120 Days From Loading BL | 20% / PI / 0; 80% / BL / 120 |
| `20-80` | 20% Advance - 80% Against Telex BL | 20% / PI / 0; 80% / BL / 0 |
| `credit60` | 100% Before 60 Days From Loading BL | 100% / BL / 60 |

Payment methods: `TT` (TT / Telegraphic Transfer), `LC` (Letter of Credit (LC)), `DP` (DP / Documents Against Payment), `DA` (DA / Documents Against Acceptance), `OA` (Open Account), `OTHER` (Other / Custom).

Cost categories: Freight; Insurance; Bank charges; Forwarder charges; Port charges; Customs-related charges; Inland logistics; Other.

Delay/closure reasons: Supplier production; Supplier documentation; Internal purchase; Artwork confirmation; Specification confirmation; Payment processing; Shipping / forwarder; Customs / clearance; Late sales requirement; Other.


## Optional GAJA page guide - local experiment, 2026-09-12

An opt-in Guide me launcher opens a native modal walkthrough with the user-requested GAJA elephant, step count, highlighted control, concise explanation, Next/Back, Skip, Finish and Escape. Reopening restarts the current page tour. Pipeline, order detail, overview, payments and settings have tailored steps; other pages use only visible heading/filter/tab/table steps. Unavailable controls are omitted. The tour never invokes application actions or changes orders, forms, roles, approvals or financials. It hides during business dialogs, closes on route/target replacement, contains keyboard focus and restores it on close. Mobile uses a bottom card; 220ms entry respects reduced motion.

Available at http://127.0.0.1:8137/#/orders in the same isolated sample. The user requested this extension; production adoption/publication remains pending. It provides page explanations, not automated completion of the full purchase lifecycle. DEC-021.


## GAJA pose refinement - 2026-09-12, DEC-022

The local sample uses three green/lime mascot poses: welcoming wave in the launcher/first tour step, pointing in intermediate steps, thumbs-up on the last available step. Pose selection follows the filtered visible-step sequence, including Back/reopen. Images are bundled locally and predecoded; no business workflow or stored data changes. This supersedes the single red mascot presentation in the sample only.


## Farming Hub guide branding - 2026-09-12, DEC-023

The local guide uses Farming Hub branding on all three mascot poses and the original Farming Hub logo in its header. Launcher, introductions and image alternatives use Farming Hub wording. This replaces the GAJA-labelled sample artwork/copy; pose progression, controls, access checks and business data are unchanged. Current asset manifest points only to farminghub-*.png.


## Persistent next-step instructions - 2026-09-12, DEC-024

The Farming Hub logo and mascot remain in a fixed, keyboard-accessible dock on pages, in business forms and while the tour is open. Tap to open guidance; tap again to close. Order guidance starts with the actual primary action already rendered for the current role. In a form, it starts with a displayed error or invalid visible field, then a review/submission explanation. Take me there closes help and focuses the target without clicking it, submitting, approving or changing values. Guide Escape leaves the underlying form and unsaved entries intact. Back/Next/Skip/Finish remain, and mobile reserves space for the dock. No AI, API key, chat input or external model call is used.

The user first considered OpenAI and then explicitly chose no API for now. The provisional AI handler, chat UI and AI tests were removed before release; preview serving remains GET-only. No key was supplied or model request executed. This local sample can be used without OpenAI setup or usage charges. Live application remains unchanged.


## Consistency fixes - 2026-09-12, local build (DEC-025 / WF-019)

Resolved locally: TD-01 UI production-day hint divergence, TD-02 missing Board/Overview status coverage, TD-21 missing Vendor master browser import. TD-03 sidebar clipping corrected; broader CSS cascade debt remains. TD-07 price/complaint/freight/import projection and tracking-batch edit checks corrected; this is not a certification of every possible multi-division operation. TD-08 forged item approval and normalized vendor identity paths corrected. TD-11 bootstrap errors now distinguish login from retryable load failures; unsaved-dialog protection, session recovery and refresh policy remain future work.

Board and Overview use the same five complete groups. Production hints now use the unchanged server item/supplier rule; no finance calculation changed. Master target scope validation was added to item, price, complaint and vendor saves. No database migration or live record changes occurred. Normal standalone review and the isolated minimal/animation/mascot build are rebuilt. Show page guides remains visible in Minimal by explicit instruction.

Unresolved business decisions: TD-04 invoice versus price-list currency treatment and TD-05 future-effective price activation. Preserve these existing rules pending explicit policy decisions; do not silently introduce conversion or revise historical price records. Suggested My work dashboard, saved views, and broader upload redesign remain proposals. The theme is still awaiting adoption, and none of these local fixes is deployed yet.


## Payment rate clarity - DEC-027 / WF-021, local build

Indian-bank fields now use direct currency-pair labels. USD remittances and supplier receipts support a separate optional USD-to-RMB BOC reference, shown in payment register and order allocation columns. Remittance reference persists with the original payment; receipt corrections may explicitly override/clear it. No rate provider is connected. Actual receipt/conversion/balances remain separate and unchanged. No production deployment or live record updates in this task.


DEC-028 release preparation: corrected shared modal/appearance-toolbar layering and notification position, and rebuilt the DEC-027 payment-reference update for publication. Persistent storage, native authentication, approval controls and actual receipt calculations remain unchanged. Publication evidence follows verification.


## Active soft-launch QA — DEC-029 / WF-023

Live testing uses Ashok/MANAGER only and retains clearly labelled QA orders, evidence, QAAS01 product and V98-QALF synthetic logistics provider. The QA reports are current evidence; earlier browser reports remain historical. These records are simulations, not real purchases, banking, shipping or insurance.

Local changes: factual stage and task owner display; required existing-shipment primary action; missing-logistics setup help; reachable existing ERP setup with authoritative base/brand mapping; missing-PLM copy correction; strict freight input parsing. No current claim of deployment, migration, historical-rate correction or complete release readiness. See QA_DEFECT_LOG.md and QA_RELEASE_READINESS.md. A verified real forwarding agent and remaining risk testing are operational prerequisites. Existing TD-04 currency-policy and TD-05 future-price-policy questions remain unresolved; no policy was invented during QA.


Final QA pass continued into 2026-09-13 IST. Ten retained live QA POs span nine suppliers and all seven configured payment terms; three synthetic BS20 complaints demonstrate per-brand/base roll-up. QAAS01 and its approved specification remain retained but live ERP setup is blocked until publication. Eight local fixes,128 native tests and31 targeted native/review checks are recorded in the QA reports; no publication or unconditional soft-launch approval is claimed.


Final browser handoff: **12 retained QA POs**, serials15–26. Ten are Port arrived and settled. QA-ASHOK-0912-12 and QA-ASHOK-0912-13 remain at Production lead time with USD30 received and USD70 outstanding each, ready for sample completion. One USD60 remittance split30/30, duplicate-reference rejection and excess-receipt correction were verified through Ashok's browser. Search QA-ASHOK-0912 with All stages / All suppliers. No test records were deleted; fixes remain local, not deployed.


Continued live QA (13 September IST): QAAS01 QA-1.1 remains pending because Ashok lacks its Reject action; QAAS02 independently verifies technical supersession, current QA-1.1 with QA-1.0 retained. Added synthetic logistics references V98-QAS2 and V97-QALF for full-reference identity tests. QA-ASHOK-0913-14 continues negative validation/return/PI/shipping checks; its exact50MiB plus second attachment saved. None of these are real business instructions. BUG-009 mascot clearance is fixed locally; see QA_ACCESS_BLOCKERS.md for precise dependencies.


Import QA continuation: BUG-010–012 fixed locally: visible tracking rejection errors, unique Ref/route-container per batch, empty-batch rejection and safe replacement-preview lifecycle. Later correction history remains. These changes are not yet live; server/review regression reports are separate from the retained live failure evidence.


Bank-rate display BUG-013 is fixed locally and verified in server/review. Planning-date permissiveness TD-06 is an observed policy gap, not an approved range change. The local code does not alter date acceptance or backfill historical rates.


Current QA handoff:15 active QA POs,11 Port arrived/SETTLED and4 open (QA12 bulk/QC plus planned20GP, QA13 lead time, QA15 date-boundary draft restored15Dec, QA16 lead time with90-day commitment). Four synthetic BS20 complaints, two synthetic PLM bases, three synthetic logistics providers and4 weekly snapshots on a separate QA-only route remain for review. No cleanup/deployment. The full340-case ledger is 235 PASS / 21 FAIL / 84 BLOCKED; prerequisites are enumerated, not disguised as passes.


## Current local Manager-independence build — 2026-09-13

DEC-030 / WF-024 add an Admin-reviewable Independent Manager workflow preset, read-only stage access, item upload/mapping entry points, vendor/price batch imports with source history, vendor audit visibility and evidence-backed freight benchmark recovery. They include all 13 prior QA fixes. Every Manager is the confirmed target; no name-specific hard-coded permission or automatic September rule. The persisted live matrix has not been changed in this session, and this build has not been deployed. Admin user/role/policy/delete/restore controls remain restricted. See [MANAGER_WORKFLOW.md](MANAGER_WORKFLOW.md) for the complete activation and operating sequence.

Native/standalone setup and complete Manager-only workflows are validated separately from live QA; current counts are in QA_EXECUTION_REPORT.md. Existing live orders and all QA creations are untouched. Outstanding finance/date-policy decisions and isolated infrastructure acceptance are not silently marked resolved.


## Live Manager workflow release — 2026-09-13

Runtime f5d5514 is deployed and healthy at https://purchase.dvjassociates.com; all 13 Manager approval grants are activated at control revision 2. Ashok and Suresh are active scoped Managers. All 29 POs / 15 QA orders and linked business collections were preserved; the policy change added one audit event. Domain and persistent volume unchanged. Current evidence is in QA_EXECUTION_REPORT.md. This supersedes earlier local-only/activation-pending notes for DEC-029/030; remaining QA/policy limits remain.

## Local mascot corner update - 2026-09-13

DEC-031 / WF-025: Guide me supports horizontal dragging and snaps to the nearer bottom corner. Focused Left/Right arrows choose a corner. The browser remembers the selected side through reloads and guide-dialog reparenting. Cancelled drags return to the saved side; resizing retains responsive corner anchoring. The standalone review build includes this update. This addendum is local implementation evidence, not a new live publication claim.

**DEC-031 / WF-025 publication, 2026-09-13:** Runtime f686901 is now live at https://purchase.dvjassociates.com. Coolify deployment plcoe5ueeg0axgxtpqwoj7r2 finished successfully; the application is running:healthy. Both bottom corners, horizontal-only dragging, click suppression, saved-side reload and guide opening were verified in the live browser. This supersedes the preceding local-only publication status for the mascot change. Business data and approval controls remain unchanged.

## Local timeline visibility update - 2026-09-13

DEC-032 / WF-026: order Overview opens its existing timeline in Minimal, including after reload and page-guide toggles. Manual collapse remains available. Fixed the observed 6px order-panel overflow at 320px by allowing the mobile Minimal grid track to shrink. Rebuilt standalone review; no live publication in this update.

**DEC-032 / WF-026 publication, 2026-09-13:** Runtime a5a9b24 is live at https://purchase.dvjassociates.com; deployment 3ontnhztuhusfj6ei7ltqodd finished successfully. The order timeline opens expanded in Minimal, survives guide toggles/reload and fits the checked 390/320px layouts. Eleven served assets match the release commit and health returns 200. All 29 POs / 15 QA orders, checked business collections and approval controls are unchanged at revision 904. This supersedes the earlier local-only publication status for the timeline update.


## Supplier item worksheet release candidate — 2026-09-13

DEC-041 / WF-036 backports the reviewed supplier catalogue and compact PO worksheet onto main. Open Order pipeline > Create purchase order, select supplier, then search/add items and enter quantities/rates in rows. Existing drafts use the same screen. Technical/price references and commercial terms are expandable. Current/Minimal and mobile supported. Server/domain/Dockerfile unchanged; audit trial remains separate. Validation: 135 native tests, 37 server/review worksheet checks, three complete configured Purchase Manager workflows (55 checks). Deployment confirmation is recorded separately after live verification.


## Worksheet publication verified — 2026-09-13

Runtime commit **8353e01f8742ca8b0e24223ea3397583a2a6a83c** is live at https://purchase.dvjassociates.com. Coolify deployment **qyvgv6b0coxnxtjh1dno47p5** finished; application running:healthy and health HTTP 200. This publishes the compact supplier worksheet independently under DEC-041 / WF-036, superseding its release-candidate status. **17 live checks passed:** committed app/style/domain bytes, Minimal/Current, catalogue selection/search/duplicate disabling, live totals, expandable terms, mobile fit/internal scrolling, no runtime errors or business writes. All **30 orders**, checked business collections, users and approval controls match the fresh pre-release baseline at **revision 961**. Persistent /app/data volume and runtime settings were retained. No audit-trial schema, FX, recovery or security policies were deployed. Evidence is privately retained in ignored test-output/worksheet-live-report.json, worksheet-live-desktop.png, worksheet-live-mobile.png and worksheet-deploy-status.json.


## USD/RMB price correction candidate — 2026-09-13

DEC-042 / WF-037 implements a required dated USD-to-RMB quote for cross-currency PO entry. RMB supplier prices divide by the entered rate for USD invoices; reverse direction multiplies. Source catalogue prices retain their currency; missing rates leave automatic prices blank and prevent proceeding. Draft edit restores FX and updates matched prices; manual overrides warn. Existing issued POs are preserved. The production-based candidate is isolated on fix/po-rmb-conversion; the same correction is available in the local audit preview. **Not pushed or deployed in this task.** The live site still runs worksheet release 8353e01 until a separate publication. No broader audit acceptance or live-data rewrite is implied.


**DEC-042 verification:** 143 native tests and 33 currency browser checks passed on this branch, covering server/review, source RMB, USD conversion, missing rate, saved edit/recalculation, manual override, Current/Minimal, mobile and printed quote direction. The independent production-based candidate also passed 37 worksheet checks and three complete configured Manager workflows (55 checks), including RMB-list/USD-invoice entry. Private review rebuilt. Local preview http://127.0.0.1:8016/ is healthy with updated UI/domain; no live data or deployment changed.


**DEC-043 / WF-038 release scope:** user confirmed manual supplier-agreed rate at PO creation, with controlled revisions for later changes, and requested publication. No automatic lookup is included. Live verification will be appended after deployment.


## Manual supplier FX publication verified — 2026-09-13

Runtime **a087dc45a20378cc8b400c1ff6cbbb6ae1a8fd8f** is live at https://purchase.dvjassociates.com. Coolify deployment **rqo6ohuhqrbcdiq5tybzyfup** finished and application is running:healthy. This publishes DEC-042/043 and WF-037/038, superseding their local-only/candidate status. Manual supplier-agreed USD-to-RMB rate/date are entered during PO creation; later changes use controlled revisions. No automatic lookup was published. **23 live checks passed**, including committed app/style/domain matches, health, required manual rate/date, blank invoice price before conversion, no market-fetch control, both themes, source selection, editable prices/totals and mobile layout. Business hashes, users and approval controls match the fresh baseline: **30 orders, revision 961**; no business writes occurred. Persistent volume/runtime configuration retained. Broader audit changes remain separate/unpublished. Private evidence: test-output/po-fx-live-report.json, po-fx-live-desktop.png, po-fx-live-mobile.png, po-fx-deploy-status.json.


## Integrated VMS feature build — 2026-09-13

DEC-044 / WF-039 adds a native **Vendor Management (VMS)** module with one Purchase login and supplier identity, profile/multiple contacts, ownership/location, expos/classifications, weighted evaluations, sample records, interactions/follow-ups, protected evidence, sourcing coverage and CSV exports. Vendor master/import, account management and PO history are reused. Primary contact/location remain synchronized across master and CRM editing; company/code, financial rules and issued history remain unchanged.

This is **local feature/vms-module source, not live** and not bundled with the separate audit trial. New databases are not seeded with CRM transactions. Existing VMS historical data, source PWA/offline queue/voice tools, column designer, old spreadsheet format, PDF/XLSX writers and cascading geography administration are not migrated by this adaptation. See VMS_MODULE.md for the complete capability map, formulas, access matrix and use steps, and VMS_TEST_REPORT.md for actual test evidence. No live records, credentials or permissions were changed.


## VMS live publication — 2026-09-13

The user explicitly requested publication of the reviewed VMS integration. Runtime **6a2a366afb01aef313c1aeed366d8eff7b1edcdb** is live at https://purchase.dvjassociates.com/#/vms through Coolify deployment **cjiv0ehnqmoajlkidfy84gfb** (finished; running:healthy). This publishes DEC-044 / WF-039 and supersedes their local-only status. Existing domain, port, single application instance, environment and /app/data persistent volume retained; no historical VMS import, role rewrite or startup CRM seed. Broader audit-trial changes remain separate.

**36 live checks passed**, covering committed app/VMS/domain/styles/guide assets, health, existing login, all VMS tabs, legacy supplier profile, creation/evaluation/sample/interaction/document forms opened and cancelled, multiple-file input, linked purchase history, Current/Minimal/mobile, mascot guidance, existing vendor master and PO pipeline. Zero browser runtime errors or business-write requests. All 32 saved state sections match the fresh predeployment fingerprint: **30 orders, revision 961**, including vendors, users, files, events, payments and approval controls. Isolated release validation already passed 156 native tests and 41 browser checks.

Use **Libraries → Vendor Management (VMS)** with the existing Purchase login. Core CRM is live; source-only historical data and unported offline/voice/PWA/export/geography tools remain outside this release as documented in VMS_MODULE.md. Private verification files remain ignored under test-output.


## Minimal standard and per-login page guides — 2026-09-13

DEC-045 / WF-040 is implemented on feature/personal-guides from the VMS production baseline. Minimal is the only theme; the top appearance/guide strip and its reserved space are removed. Users & settings begins with My preferences, where each signed-in user saves Show page guides for their own account. Default is off; saves/reload/new sessions restore that account's preference. Other users, roles, scopes, POs, financials, approval controls and issued history remain unchanged. Mascot help, animations/reduced motion and expanded order timeline remain.

This is a **local, unpublished feature**. The preceding VMS publication remains the live baseline until this feature is explicitly released. The isolated preview at http://127.0.0.1:8138/#/settings shows the new controls. See PERSONAL_PREFERENCES_TEST_REPORT.md for current validation; older toolbar/theme test records are historical evidence.


## VMS missing-module correction — local, 2026-09-13

DEC-046 / WF-041 is implemented on feature/vms-module-parity, based on pending DEC-045 personal-guides code. All twelve original module entry points are restored: Dashboard, Vendor Follow-up, Vendors, Analytics, Expos & Fairs, Product Lines, Component Tags, Sourcing Risk, Pending Sync, Get the App, Users & Roles and Settings. Added grouped analytics/drill-down, dedicated catalogues, product classifications, location hierarchy, dated currency references, shared user controls, browser installation metadata and an account-owned automatic sync queue with explicit conflict review.

Preview http://127.0.0.1:8138/#/vms. **Unpublished; production remains runtime 6a2a366.** No live data was changed. Validation: 169 native tests and 92 browser checks; see VMS_PARITY_REPORT.md for current evidence and remaining source differences. Offline cold-start business editing, new-vendor/file offline capture, native APK, voice/column tools, legacy spreadsheet/PDF/XLSX/geography imports and historical migration remain unported; restored module navigation is not a claim of complete legacy feature parity.


## VMS working-model audit — 2026-09-13

The aed1a0a candidate passed its 169 native and 92 browser regression checks again, but the added 23 practical scenarios exposed 15 consolidated findings (five high-priority). Visit discovery, required follow-ups, latest-only action selection, repeated offline visits, evidence acknowledgement, chronological history, Indian date boundaries and shared geography reconciliation require attention. See [VMS_WORKFLOW_AUDIT.md](VMS_WORKFLOW_AUDIT.md) and its execution ledger. The audit branch is audit/vms-working-model; application behavior and production remain unchanged. Recommended working-model changes are proposals, not implemented or approved rules. Do not describe the candidate as ready for unrestricted visit/follow-up rollout solely because its previous regression suite passed.


## Local cleaner module layout - 2026-09-13, DEC-048 / WF-042
Implemented on feature/clean-module-layout, based on the audited twelve-module VMS candidate. Unpublished. Preview: http://127.0.0.1:8138/#/home . Default home now has Order Management and Vendor Management System. Order Management opens four divisions; LAE Import retains Overview, Order pipeline, Tasks & follow-ups, Payments, Shipping & freight, QC & documents, Vendor master, Item master, Supplier price lists and Product Lifecycle. Other divisions have Pending development pages. VMS retains all twelve sections in its own sidebar. Shared Users & settings, version history, personal guides and persistent mascot remain. Old routes work; no domain/API command, permission, financial or data-model changes. New public navigation asset is included in native server and review build. 76 layout checks plus 39 core VMS and 53 parity browser checks passed in isolated authenticated/review modes. See MODULE_LAYOUT_TEST_REPORT.md. Pending VMS audit business/workflow repairs remain pending; the VMS guide's obsolete navigation target/copy was updated for this layout only.


### Local sidebar overlap fix - 2026-09-13
Corrected expanded Master data & products overlapping All divisions / Modules on shorter screens. Sidebar children retain their height and the existing outer sidebar scrolls. No navigation or business behavior changed. Five viewport checks and all 76 server/review layout checks passed. Unpublished.


### DEC-049 - Sidebar shortcut cleanup
Removed the redundant All divisions sidebar button. Use Order Management to return to division selection. Local preview updated; unpublished.


### DEC-050 / WF-044 - Bottom module dropdown
Replaced top module buttons and Modules footer link with one bottom dropdown. Order Management opens division selection, VMS opens its dashboard, and logo opens home. Existing contextual tools and routes remain. Local preview only.


### Live data reset completed - 2026-09-13, DEC-051 / WF-045
Revision 968: zero orders, remittances and complaints. Retained 37 genuine vendors, 129 bases, 387 items, 106 genuine price records, 98 freight rates and all three accounts. Explicit QA-only master additions and transactional records archived following full-backup/recovery drill. Next serial 31; no renumbering. Evidence BLOBs and original audit retained. See SOFT_LAUNCH_RESET_REPORT.md. This is a live data operation, not publication of the local layout/dropdown candidate or closure of remaining audit findings.


### Live next PO serial is 1 - DEC-052 / WF-046
2026-09-13, revision 969: user-requested one-time serial restart applied after confirming zero orders. Live bootstrap verifies nextOrderSerial=1. All other collections, masters, accounts and archived historical records unchanged. Consistent backup and audit event retained. This supersedes the preceding next-serial-31 baseline.


### DEC-053 / WF-047 - ERP/Tally reference foundation (local only)
feature/erp-reference-foundation adds permanent references across 15 supported record types, backed-up initialization, immutable counter/namespace protection, scoped register, Admin manual ERP/Tally company mapping and read-only common JSON export. PO/item/base/vendor/payment/complaint surfaces expose compact references; issued records/calculations unchanged. Tally is the accounting base behind the intended ERP frontend. No live release, connector, push/pull, voucher posting or external-ID correction workflow. See ERP_REFERENCE_FOUNDATION.md and ERP_REFERENCE_TEST_REPORT.md. Earlier live reset/serial baseline remains unchanged.


## Reference format update - DEC-054 / WF-048
New LAE Import PO references use FH-LAE-I-PO-1, then FH-LAE-I-PO-2. All newly allocated software references use unpadded positive integers. Already-assigned references retain their exact text and ERP integration keys, including padded or generic PO forms. Counters remain monotonic per record type across formats and divisions; no renumbering or reuse. Local candidate only.


## DEC-055 / WF-049 - ERP safeguards candidate
Local branch feature/erp-order-safeguards extends the reference foundation with 17 supported types, strict registry validation, historical PO/supplier document duplicate guards, mandatory commercial invoice number/date, command/upload receipts, printed/searchable PO references and an always-visible state/role-aware 12-group order guide. No approval-policy expansion, financial-formula change, live writes or deployment. See ERP_ORDER_SAFEGUARDS_REPORT.md.
**Scale gate remains open:** provisional 10,000 one-line POs totaling ?300 crore generated 46.75 MB bootstrap data and a 2.45-second simple write. Twenty same-revision requests took 18.95 seconds (one commit, 19 safe conflicts). Entity-storage/paginated APIs, realistic load/UAT, production recovery and ERP/Tally contract work remain required. The guide is English pending language input; it has not been validated with representative staff.

## DEC-056 / WF-050 - Automatic PO number (local candidate)
New POs receive FH-LAE-I-PO-N as both PO number and permanent reference on save. The PO field is read-only; supplier PI numbers remain manual. Existing nonempty saved PO numbers and snapshots are preserved. Blank unissued drafts acquire their existing reference on save. Collision skipping, immutable numbering and missing-registry rejection are covered by native checks; browser coverage includes server and standalone modes plus three complete Manager workflows. No live release or production data changes.

## Pending changes published - 2026-09-13
Runtime 519f9fee2d87ed7f8646ac46a502f1128df432b4 is live at https://purchase.dvjassociates.com through Coolify deployment bplm8iwbj2ojap0qttjiwx4l (finished, running:healthy). This publishes the implemented Minimal personal settings, VMS module expansion, clean module hierarchy/bottom selector, permanent ERP/Tally reference foundation, reference/retry safeguards, guided order steps and automatic PO numbering (DEC-045/046/048-050/053-056). Supersedes their local-only publication status; audit recommendations and pending divisions remain unimplemented.
196 native tests passed; three Manager workflows passed 61 checks; automatic numbering passed six server/review browser checks. A consistent 89,571,328-byte live SQLite backup was restored and migrated locally before deployment. All existing business collections were preserved. Live startup initialized permanent references once, revision 969 to 970. Thirty-nine live checks passed; account, evidence, archive and original audit hashes plus SQLite integrity were verified separately. Zero live test orders/business write requests; retained 37 vendors, 387 items, 106 prices and next PO/reference 1. Domain, single instance and /app/data storage retained. See RELEASE_2026-09-13_REFERENCE_MODULES.md.

## Arrival costing addition — 2026-09-17 (DEC-057 / WF-051)
Final costing is an order tab available for arrived shipments, following the existing port-arrival and settlement flow. Includes inward BOE multiple-file upload, numbered commercial-invoice selection, quantity/price reconciliation, nine actual INR cost components, separate GST, explicit non-USD conversion, proportional product costs, CSV export, provisional saves, controlled finalization/reopen with retained history, permanent LC references and two Approval controls stages. Order guide now includes final step 13 and the timeline includes costing. Existing orders without records display costing pending; no costs are fabricated or historical orders bulk-modified. Manual BOE entry, payment/expense evidence review and invoice-value allocation remain practical limitations; no OCR, warehouse receipt or Tally posting is added. See ARRIVAL_COSTING.md and release report for verification/publication status.

### Arrival costing publication — 2026-09-17
DEC-057 / WF-051 is published in runtime cd87b60 through deployment hdaqomsos7zk6dagzziiwiom (finished, running:healthy). Candidate-only status is superseded. 205 native tests, 29 server/review costing checks, three full Manager workflows (68 checks) and 45 live checks passed; backup/restored-copy rehearsal and live preservation verified. Existing business data retained; LC counter initialization alone moved revision 1007 to 1008. No live test orders or business-write requests. See ARRIVAL_COSTING_RELEASE_REPORT.md for evidence and scope.

## Local process-exemption candidate — DEC-058 / WF-052
feature/process-exemptions adds an all-stage Processes & exemptions view, clickable 25-stage timeline, Manager/Admin per-order action-limited grants, due/responsible tracking, persistent pending indicators, revocation and retained history. Actual deferred sample/QC can be completed after permitted later milestones; actual fulfilment closes the exception. Permanent EXM references and usage audit added. Financial/identity controls remain mandatory. This is a tested local trial with synthetic preview only; the stage extent still needs clarification from the incomplete original request. The live arrival-costing release remains unchanged.

### Confirmed pre-QC exemption scope — DEC-059, 2026-09-17
The local candidate now limits exemptions to early supplier acknowledgement, specification and artwork dependencies. Sample QC and everything after it cannot be bypassed. Actual QC approval requires those early confirmations; a QC decision closes exemption access permanently. Wider trial options and late sample/QC completion extensions were removed before release. All-stage viewing and early pending-work updates remain. This supersedes the preceding unresolved trial scope. Live site remains unchanged.


### Process exemptions published — 2026-09-17
DEC-058/059 and WF-052/053 are live in runtime ec0863ffa49450cc8a36f63e03fb9611c849a107 through Coolify deployment phgvkrkb9eliy749fqpjvhes (finished, running:healthy). This supersedes local-only publication status; only the confirmed pre-QC catalogue was deployed. Manager/Admin early exceptions retain pending work and history. Sample QC and every later stage remain mandatory. Backup/restored-copy rehearsal passed; 58 live checks passed with zero runtime errors or business-write requests. Existing records are preserved; EXM counter initialization alone moved revision 1008 to 1009. See PROCESS_EXEMPTIONS_RELEASE_REPORT.md.


## Concurrent work candidate — 2026-09-21
DEC-060 / WF-054 adds dependency-aware saves, explicit conflict review with retained form/files, and idle refresh every 15 seconds/on focus. Independent orders/suppliers/personal settings can save from concurrent views. Same-record and shared catalogue/configuration changes still require review. No automatic field merge, schema migration, permission change or production-capacity certification. Validated: 225 native tests, 16 concurrent browser checks, three complete Manager workflows (68 checks). Publication evidence will be appended to CONCURRENT_ACCESS_RELEASE_REPORT.md.

## Supplier PI in Order pipeline — 2026-09-21
The local DEC-061 / WF-055 candidate shows the current saved Supplier PI number and PI date in the Order pipeline table, **Awaiting PI** when absent, and the same reference on board cards. Pipeline search now matches the PI number; CSV export adds Supplier PI number/date. It reads existing order data only and changes no workflow, status, identity, calculation, API or database shape. Server and standalone review modes passed 58 focused browser checks, including search/export/board/mobile and no business writes. Not yet published.

**Publication:** Runtime `364866ca6b9878b8dffa75b14f2a67d4fcbefb10` is live through deployment `zx4csoitx8proml4nxodw0cg` (finished; running:healthy). Eighteen live read-only checks passed. Fresh backup/restored-copy rehearsal and post-release preservation passed; one concurrent user price-list addition was retained and audited. See SUPPLIER_PI_PIPELINE_RELEASE_REPORT.md. This supersedes the local-only status above.

## Expired-session recovery candidate — 2026-09-21
DEC-062 / WF-056 keeps an open form and browser-selected files when an eight-hour session or CSRF token expires. The same account can sign in inline, review unchanged entries and press Save again; another valid account is rejected and successful reauthentication never submits automatically. The original edit context remains pinned, so a concurrent change still follows DEC-060 conflict review. No business data, role, workflow, calculation, API shape, session lifetime or database schema changes. Validated with 225 native tests, a 23-check two-user/session browser workflow, standalone review startup and mobile visual inspection. Publication evidence is recorded separately after live verification. This resolves the expired-session portion of TD-11; unsaved browser-tab closure remains outside this change.

**Publication:** Runtime `6efbf29813a59ba372fd5755d014692a41713209` is live through Coolify deployment `matuydmgjm7fvtjyv71mv3va` (finished; running:healthy). Fifteen read-only live checks, fresh backup/restored-copy rehearsal and final record-preservation checks passed at unchanged revision 1355. See `SESSION_RECOVERY_RELEASE_REPORT.md`. This supersedes the candidate publication status above.

## Controlled Item Master correction candidate — 2026-09-21
DEC-063 / WF-057 adds **Edit item master** to the PLM brand-variant row and allows a Purchase Manager or Admin to correct the ERP Item Code and configured brand code with a mandatory reason. The permanent item/software reference stays fixed. Used items cannot move to another Base Item Code or supplier, and existing issued PO lines, complaints and audit snapshots are not rewritten. Duplicate ERP codes and duplicate brand mappings remain blocked. The live `PW8RG` observation is the motivating case only; this candidate does not modify that live record. Focused domain tests and 39 server/standalone browser checks passed.

**Publication:** Runtime `d11918f147a236e85c5f010e5373d923ecc0c03d` is live through deployment `biiv5slzzxdju89x2dugfdov` (finished; running:healthy). Sixteen read-only live checks and final preservation passed at unchanged revision 1372. The `PW8RG` master and issued PO-23 snapshot were not modified during verification. See `ITEM_MASTER_CORRECTION_RELEASE_REPORT.md`; this supersedes the unpublished candidate status.


## Concurrent access published — 2026-09-21
DEC-060 / WF-054 is live at https://purchase.dvjassociates.com in runtime **6578f18501f135c70000c54390da253db291ddca**, Coolify deployment **veyiohrvuqauviaswztf9eyk** (finished; running:healthy). This supersedes the preceding candidate/publication-pending status. Independent order/vendor/personal-setting saves and retained-entry conflict review are published; same-record/shared-dependency conflicts still require explicit review. Refresh open browsers once to load the new client.

225 native tests, 16 two-user/server/review browser checks and three complete Manager workflows (68 checks) passed. Fresh consistent SQLite backup **399114240 bytes** passed integrity and candidate startup on an isolated server-side restored copy. All saved state and protected account/evidence/audit/archive/retry tables matched exactly. The initial network download timed out; no partial download was used as recovery evidence.

**66 live checks passed**, including committed assets, two independent live sessions, authenticated revision endpoint, existing module/workflow navigation and mobile layout. Zero browser runtime errors or business-write requests. Post-deployment SQLite verification preserved all 20 original orders, existing master records, attachments, accounts, archive rows, audit history and retry receipts. Live work progressed from revision 1326 to 1335: 1 new order and 2 new files were reconciled to 10 user audit events. The live order count was 21; no rollback or migration was performed. Unchanged masters: 37 vendors, 388 items and 106 price lists. Existing domain, port 8000, single instance and persistent /app/data retained. No migration or reference reset. Private reports/backups remain outside Git in ignored operator storage and the application data volume.


## Unpublished Domestic BOM trial — 2026-09-24
Branch codex/domestic-bom adds LAE Domestic Model BOMs, Can-set BOMs and Item Master. Source: 33 workbook components with pictures plus four user-specified motor/pump items, four photographed models, CS1 linked to TX-MM1 and CS2 shared by GJ-MM2/3/4. Reuse the source six-column layout, input quantities/rates, revision history, permanent references, scoped native storage and isolated browser review.

This trial is not live. Can sets start empty; unprovided rates, model-frame mappings and quantities remain pending. Quotations/price comparison, manual stock/MRP, cost actualisation, production and ERP integration are not implemented in this trial. Native Import workflows remain unchanged. See DOMESTIC_BOM_TRIAL.md for startup and verification.


## Unpublished assembly hierarchy update — 2026-09-24
DEC-065 / WF-059 extends the Domestic trial to reusable frame, motor/pump, can, engine and other assemblies. Machine detail is Major BOM; View assembly parts opens the saved component/photo table. CS1/CS2 remain shared as agreed. Fresh preview catalogues include one empty frame assembly per model; no frame item or additional component quantity is guessed. Existing browser data, references and earlier revisions remain intact. Direct purchased major units are supported. This remains a local trial, with no live deployment.


## Domestic release candidate — 2026-09-24
DEC-066 / WF-060 extends DEC-064/065 with shared Domestic supplier creation, current-item XLSX template download, XLSX/CSV review/import, supplier rate comparisons, immutable quotation/evidence history and deliberate quote selection in BOM revisions. Current source catalogue remains 37 items, four photographed models, CS1/CS2 and four empty frame assemblies; unprovided compositions, quantities and prices remain pending. This supersedes the earlier trial statement that quotation comparison is unimplemented. Stock/MRP, actual purchase receipts/cost actualisation, production and ERP connectors remain outside this release. Publication and exact verification status are in DOMESTIC_RELEASE_REPORT.md. Import orders, payments and master data are preserved.


## Domestic BOM and price lists published — 2026-09-24
DEC-064–066 / WF-058–060 are live at https://purchase.dvjassociates.com in runtime **803bf34346735f781f1008c5d9000777ce50ded1**, deployment **dihpggiuw45cg7swfijdky31** (finished, running:healthy). This supersedes the prior local-only/candidate status. **241 native tests, 52 local browser checks and 39 live read-only checks passed.** A fresh consistent 507,609,088-byte SQLite backup and restored-copy candidate rehearsal passed. Original orders, payments, masters, accounts, evidence, audit, references and serials were preserved; only reference setup and the approved source catalogue were added. No test supplier or price data was seeded. Both active Managers already had Domestic access; no scope change was needed. Assembly contents/quantities and supplier rates remain for the user to enter. See DOMESTIC_RELEASE_REPORT.md and DOMESTIC_PRICE_LIST_GUIDE.md.


## Local BOM selection candidate — 2026-09-24
DEC-068 / WF-062 replaces the BOM editor dropdown/Add row with a searchable picture-and-name list. Click once to add, then edit quantity/price in the original workbook table. Added markers prevent duplicates; unsaved values and manual-price choices survive row changes. 16 focused native tests and 66 local server/review browser checks passed. Live runtime remains the previously published build; see DOMESTIC_BOM_PICKER_REPORT.md. DEC-067 / WF-061 now requires a downloaded recovery ZIP before every future live release, retaining the five newest verified managed copies.


**Publication verified, 2026-09-24:** runtime **9f7c3c804518dfed6db954bebdb7fa0cd2eeea58**, Coolify deployment **iqbhj3adw7rti1f0eyof60tk** (finished; running:healthy). **241 native tests, 66 local server/review browser checks and 42 live checks passed.** The picture/name click-to-add BOM editor is live. A fresh **464,872,834-byte recovery ZIP** was downloaded/packaged and checked against the server snapshot; isolated restored-copy candidate startup preserved all data. The archive includes the complete database/evidence and matching previous running source. Five-copy retention applied: 1 verified ZIP currently retained, 0 older ZIPs removed. Live business workspace is unchanged at revision **1513**; all accounts, uploaded bodies, audit rows, archives and retry receipts match the pre-release snapshot. Browser verification made **zero business-write requests**. This supersedes DEC-068 / WF-062's local-only status. Private evidence remains under test-output/bom-picker-release/ and backups/releases/.


## Local candidate — BOM Remove and manual supplier prices (2026-09-24)
DEC-069/070 and WF-063/064 extend the released Domestic picker/quotation flow. Selected catalogue rows now expose Remove beside Added. Price lists now offer Enter prices with source photos, item names/codes and current saved Used in BOM labels; search by any of these codes and filter by segment. Review/back-to-edit/save retains quotation evidence and history. Upload/download remain supported. No master or saved BOM is automatically repriced and permissions/formulas remain unchanged.
Verified locally: 17 focused native tests, 94 picker browser checks and 49 manual-price browser checks across authenticated server and standalone review, including 390/320px. Generated evidence and downloadable template identities/rates/formula absence verified. See MANUAL_PRICE_ENTRY_REPORT.md and DOMESTIC_BOM_PICKER_REPORT.md. These follow-ups are not deployed; the previous published runtime remains the live baseline. The mandatory downloaded recovery ZIP/five-copy gate applies before their eventual publication.


**Publication verified, 2026-09-24:** runtime **8f24c088b8fa25c7d098ccc39aed69d8f9f7b255**, Coolify deployment **nhhrvupva9q8qyiyq7zeusxn** (finished; running:healthy). Manual supplier prices with photos/item codes/Used in BOM and same-row BOM Remove are live. **242 native tests, 143 local server/review browser checks and 56 read-only live checks passed.** A fresh **464,874,649-byte recovery ZIP** was downloaded and verified, including the complete database/evidence and matching previous running source. Extracted-database integrity and isolated candidate startup preserved all data. Retention: 2 verified managed ZIPs, 0 older ZIPs removed. Live workspace remains at revision **1513**; accounts, evidence bodies, audit records, archives and retry receipts match the pre-release snapshot. No live business-write requests were made. This supersedes local-only status for DEC-069/070 and WF-063/064. Private evidence: test-output/manual-entry-release/; recovery archives remain outside Git in backups/releases/.


## Domestic comparison candidate — 2026-09-24, DEC-071
Price lists adds Compare prices with selectable supplier columns and same-supplier old/new quotation selection. Shows photo/item code/current BOM usage, rate/date/reference, lowest comparable rate, INR and percentage differences, and missing/zero/unit-change states. Five focused native and 48 authenticated-server/standalone browser checks passed; desktop/mobile inspected. Read-only with no data migration or automatic repricing. See DOMESTIC_PRICE_COMPARISON_REPORT.md for validation and publication status.


**Publication verified, 2026-09-24:** runtime **ef945cc01a51099f3c27e13a61122ff3e6be862f**, Coolify deployment **k11t2xx3yzvakh3vpjkc20xa** (finished; running:healthy). Domestic Price lists → Compare prices is live, with supplier comparison and same-supplier old/new quotations. **247 native tests, 97 local server/review browser checks and 61 read-only live checks passed.** A fresh **464,877,213-byte recovery ZIP** was downloaded and verified with full database/evidence, matching prior source, archive/member hashes and isolated restored-copy startup. Retention: 3 verified managed ZIPs, 0 older ZIPs removed. Workspace revision **1513**, accounts, evidence bodies, audit records, archives and retry receipts match the pre-release snapshot. No live business-write requests were made. Supersedes candidate publication status for DEC-071 / WF-065. Private evidence: test-output/price-comparison-release/; recovery ZIPs: backups/releases/.


## Fresh Domestic full-flow verification — 2026-09-24
247 native, 331 local browser and 72 live read-only checks passed. Purchase Manager completed supplier/item creation, manual/XLSX quotations, comparison, six can/frame assemblies, all four model costs and deliberate quote/assembly revision adoption with preserved history. Live workspace remained at revision 1516 with no business writes. Live Domestic readiness: 37 items, four models, three newly requested suppliers available, zero saved quotations, six empty assembly BOMs, zero costed models. Actual prices/composition/quantities remain operator inputs. No runtime change or deployment. See DOMESTIC_FULL_FLOW_TEST_REPORT.md for exact scope and deferred modules.


## Frame BOM save fix — 2026-09-24 candidate
Assembly creation now opens its parts editor directly. BOM save validation stays beside Save and focuses missing/invalid fields, preserving selected parts. Pending quantities and prices may still save as Draft with a user revision reason. Locally verified: 247 native tests and 328 browser checks (116 frame, 94 picker, 118 integrated flow). No live business records changed during diagnosis. Publication is recorded after backup and live verification.


**Publication verified, 2026-09-24:** runtime **45b19d41f38ce9672f36ae3531dc261686941baa**, Coolify deployment **fvlltkmx31apzhb0h9pvlste** (finished; running:healthy). Frame assembly creation opens the parts editor; BOM save errors now have persistent, field-specific guidance beside Save. **247 native tests, 328 local server/review browser checks and 87 read-only live checks passed.** The live check exercised missing-reason recovery for all four frames and mobile 390/320px layouts without submitting business mutations. A fresh **464,883,507-byte recovery ZIP** passed download hashes, archive verification and isolated restore/startup checks. **4** verified managed backups retained; 0 older copies removed. Complete workspace revision **1516**, accounts, evidence, audit, archives and retry receipts match the pre-release snapshot. Supersedes candidate status for DEC-072 / WF-066. Private evidence: test-output/frame-save-release/.


## Local candidate — Assembly supplier totals (2026-09-24, DEC-073)
Implemented: Assembly BOM → Compare assembly cost and Price lists → Compare prices → Assembly totals. Compare one saved assembly at a time, selected suppliers and reference supplier; show total INR for one assembly, priced-part coverage, difference/percentage, lowest complete total and photo/quote breakdown. Missing inputs remain incomplete; no BOM repricing or business mutation. Confirmed current composition is required, while unknown saved manual rates do not prevent using valid supplier quotations. This is not historical machine-snapshot costing or PO creation. Verified: 256 native tests and 152 server/review browser checks; see DOMESTIC_ASSEMBLY_COMPARISON_REPORT.md. Not deployed.


## Domestic purchase orders — candidate 2026-09-24 (DEC-074)
Domestic now supports BOM-based vendor PO drafts, automatic FH-LAE-D-PO-n references, selected assembly parts, quantity multiplication, quoted/manual INR rates, required commercial terms, reasoned draft editing, Manager/Admin approval/issue, retained cancellation and pictured Print / Save PDF documents. Executives prepare drafts. Issued snapshots retain the BOM revision and agreed content. Current scope ends at PO issuance; it does not implement Domestic receipts, supplier payments, stock/MRP consumption, GST calculation or ERP push/pull. Those remain later development. Candidate tested locally; live release evidence is recorded in DOMESTIC_PO_RELEASE_REPORT.md.

**Publication verified, 2026-09-24:** runtime **7ed0898cc34fdd7e9ec97da7802f45e0d1c09112**, Coolify deployment **3xnrtzsjedqt7nbv6kgddydo** (finished; running:healthy). Assembly supplier-total comparison and BOM-based Domestic purchase orders with pictured PDF output are live. Executives prepare drafts; Managers/Admins issue and cancel. **264 native tests, 17 final focused checks, 184 local server/review browser checks and 22 read-only live checks passed.** Nine served runtime files match the tested commit. A fresh **464,909,914-byte recovery ZIP** passed download/hash, archive and isolated restored-copy startup verification; **5** verified managed ZIPs retained, none removed. Workspace revision **1528** and all business content remain unchanged; accounts, evidence bodies, audit records, archives and retry receipts match the backup exactly. Zero live business-write requests or runtime errors. No demonstration data was published. Supersedes candidate-only publication status for DEC-073/074 and WF-067/068. Domestic receipts, payments, stock/MRP and ERP transfer remain outside this release. Private evidence: test-output/domestic-po-release/; recovery ZIPs: backups/releases/.

### Local candidate — Domestic supplier GSTIN/PAN (2026-09-24)
Supplier creation supports optional identifiers; Supplier master displays GSTIN/PAN with Manager/Admin reasoned editing. New/re-saved Domestic PO drafts and their PDF include recorded identifiers. Existing issued POs unchanged. Format validation only, no registration lookup. DEC-075/WF-069; not yet live.

Verification: 20 focused native tests and 38 browser checks passed across authenticated server and standalone review modes. Supplier tax edits survive reload; pictured PDFs retain the saved supplier identifiers after master changes. Both builds completed successfully. No live data changed.

**Publication verified, 2026-09-24 — DEC-075 / WF-069:** Supplier GSTIN/PAN changes are live at runtime 609bdce8bec24545aa152347ba50552ea9ad009f, Coolify deployment 3zphtqiphctqkty03jtvuyuj (finished; running:healthy). 20 focused native tests and 38 server/review browser checks passed before release; 26 read-only live checks passed. New supplier fields, existing-supplier tax edit with required reason, exact served source bytes and role retention verified. Fresh 464,926,368-byte recovery ZIP passed download/archive/hash and isolated restored-copy startup verification. Five verified managed ZIPs retained; oldest verified ZIP pruned. Entire workspace revision 1531, accounts, evidence, audit, archives and retry receipts match the pre-release snapshot exactly. Zero business writes during live checks. Supersedes local-only status above. Private evidence: test-output/domestic-tax-release/; backups remain in backups/releases/.

### Domestic supplier addresses — local candidate, 2026-09-24
Add supplier includes full address. Existing Domestic suppliers have reasoned Manager/Admin Edit address. PO/PDF displays saved address; historical issued records remain unchanged. DEC-076/WF-070.

**Publication verified, 2026-09-24 — DEC-076 / WF-070:** Domestic supplier addresses are live at runtime 3b938c58b36deba6e446db1a00bc6b9e75675608, Coolify deployment xdwsxo0mmbebkom2lej3jodh (finished; running:healthy). 22 focused native tests and 46 server/review browser checks passed; pictured PO layout visually inspected. 30 read-only live checks verified new/existing address fields, reason requirement, source bytes, health and retained permissions. Fresh 464,929,276-byte recovery ZIP passed checksum/archive/isolated-restore startup verification. Five verified managed ZIPs retained; oldest verified ZIP removed. Workspace revision 1535 and complete business content, accounts, evidence bodies, audit, archives and retry receipts match the pre-release snapshot exactly. Zero live business writes. Supersedes candidate-only status. Evidence: test-output/domestic-address-release/; private ZIPs: backups/releases/.

### Domestic Bill to / Ship to — candidate 2026-09-24
Separate billing/shipping details, Same as Bill to, supplier PIN/mobile fields and saved contact details on PDF. Old drafts need billing completion before issue; old issued orders stay unchanged. DEC-077/WF-071.

**Publication verified, 2026-09-24 — DEC-077 / WF-071:** Runtime 01542b99790558cf5462dd0b09403c5e39bb2e73; Coolify wwf3wieav2nexfudfsqusjl2 finished, running:healthy. Bill to/Ship to, Same as Bill to and supplier PIN/mobile snapshots are live. 25 focused native tests, 54 server/review browser checks and 32 read-only live checks passed; PO print layout visually inspected. Fresh 464,930,864-byte recovery ZIP verified by checksum/archive/isolated restore with zero startup business changes. First incomplete download rejected before deployment; counted-stream retry matched exact server size/hash. Five verified ZIPs retained, oldest verified ZIP removed. Workspace revision 1537, accounts, evidence, audit, archives and retry receipts unchanged from backup. No live business writes. Existing issued snapshots remain unchanged; legacy drafts must complete Bill to before issuing. Supersedes candidate status. Private evidence: test-output/domestic-billship-release/; ZIPs: backups/releases/.

### Company billing and order contact — candidate 2026-09-25
New Domestic POs prefill Farming Hub Private Limited Erode billing address/GSTIN and offer manual Purchase contact phone printed on PO/PDF. Existing orders retained. DEC-078/WF-072.

**Publication verified, 2026-09-25 — DEC-078 / WF-072:** Runtime 3eb9aa9a8b99418a7f90449bfe95fb1016b2ad5b; Coolify abnrrmn6e9wibvsksaoah1wx finished, running:healthy. Exact user-supplied company Bill to defaults on new Domestic POs and manual per-order Purchase contact phone are live. 26 focused native tests, 62 final server/review browser checks and 34 read-only live checks passed. Final PDF layout visually inspected after correcting label encoding. Fresh 464,930,345-byte recovery ZIP passed checksum/archive/isolated restore verification; five managed verified ZIPs retained, oldest verified ZIP pruned. Entire workspace revision 1538, accounts, uploaded bodies, audit, archives and retry receipts match the pre-release snapshot. Zero business writes during live verification. Existing saved billing and issued snapshots unchanged. Supersedes candidate status. Private evidence: test-output/domestic-contact-release/; backups: backups/releases/.

2026-09-25, candidate DEC-079: Domestic PO PDF omits supplier code/redundant logo subline, places Bill to / Ship to before items once, and uses a bordered pictured table with repeating headers. Existing order screens and snapshots unchanged. 11 native PO tests and 72 server/review browser checks passed; one-page and four-page PDF checks and visual inspection completed. Release pending backup and live verification.


**Publication verified, 2026-09-25 — DEC-079 / WF-073:** Runtime 46d7ddd2ba256c8a43c4c1f2dbe7533e10ba5c7f; Coolify el7r4325xrrjng0plfqqywf8 finished, running:healthy. Domestic PDF-only layout is live: supplier code/redundant logo subline omitted, Bill to/Ship to first-page-only, bordered pictured item table with repeating headers. 11 native PO tests, 72 server/review browser checks, one/four-page PDF pagination checks and 39 read-only live checks passed. Live issued PO FH-LAE-D-PO-1 rendered as two pages; all 14 lines retained, addresses only on page one; both pages visually inspected. Fresh 465,039,849-byte recovery ZIP passed checksum/archive/isolated restore; five verified ZIPs retained, oldest verified ZIP pruned. Final print-background-only candidate additionally passed restored-copy startup. Workspace revision 1547 and all business content, accounts, file bodies, audit, archives and retry receipts exactly unchanged. Zero live business writes or runtime errors. Supersedes candidate status above. Private evidence: test-output/domestic-pdf-release/; recovery files: backups/releases/.


2026-09-25 candidate DEC-080: both mobile numbers visible near top of Domestic PO/PDF. Draft has supplier number defaulted from master and editable per order; existing purchaseContactPhone now labelled Purchase Manager mobile number. Missing values visible as Not recorded. Issued records unchanged; release pending.


**Publication verified, 2026-09-25 — DEC-080 / WF-074:** Runtime 335a6cd9bdae91ba40d94f94c2e9db1752eb0933; Coolify d8nmyobjglmb8vkou17ztqj8 finished, running:healthy. Supplier mobile and Purchase Manager mobile appear above PO/PDF items. Supplier number can be entered per draft, prefilling from master without modifying it. 12 native tests, 78 server/review browser checks, one/four-page PDF checks and 41 read-only live checks passed. Live two-page PO confirmed both contact labels on page one; missing supplier snapshot phone remains explicitly Not recorded. No historical contact backfill. Fresh 465,040,664-byte recovery ZIP passed checksum/archive/isolated restore; five verified ZIPs retained. Workspace revision 1547 and all business records/accounts/file bodies/audit/archives/retry receipts unchanged. Zero live business writes or runtime errors. Supersedes candidate status. Private evidence: test-output/domestic-mobile-release/; recovery ZIPs: backups/releases/.

## 2026-09-26 — Local repair candidate (not published)

DEC-082–084 / WF-076–078 supersede the earlier latest-only VMS reminder behavior and broad conflict description for enumerated Domestic edits. VMS supports direct Record visit, optional next action, all scheduled follow-ups, chronological/outcome history, India dates, multiple offline visits and dirty-page-safe refresh. Shared location text is protected from stale CRM hierarchy IDs. Domestic PO/BOM/address/tax saves guard their actual dependencies; edit tokens are compact and bounded. Native/review build contracts, CI workflow and read-availability health/redacted slow-error logs added.

See [repair report](ENGINEERING_REPAIR_REPORT.md) for current checks and unresolved scope. This is a local candidate; the previous live release record remains authoritative. Storage normalization, paginated workspace loading, complete VMS correction/search/context features, evidence lifecycle, off-site schedule/alerts and production sizing are not completed by this pass.


### 2026-09-26 authorized release candidate
User authorized publication of verified technical repairs: 287 native tests and 24 browser checks passed; reference lookup and Domestic conflict route corrected (DEC-085/WF-079). Large-scale stress still failed (17/20 at 10,000 orders); schema migration and off-site backup decisions remain pending. See ENGINEERING_REPAIR_REPORT.md for limits and later release evidence.


### 2026-09-26 engineering repairs published
DEC-082 through DEC-085 / WF-076 through WF-079 are live in runtime `88a630393f63b63211d41aca02c63cf0282cb9d2`, deployment `k34g9op2bnial2cfzkddmird` (finished/healthy). Supersedes their local-only publication status. 49 live read-only checks passed; fresh downloaded ZIP/isolated restore and retention of five backups verified. Concurrent user changes from revision 1564 to 1571 were reconciled against audit with all original protected rows preserved. See [engineering repair report](ENGINEERING_REPAIR_REPORT.md) for measurements, preservation and remaining scale/off-site limits.

## Local vendor-type and terms-master candidate — 2026-09-26
DEC-086/WF-080 adds typed Supplier/Logistics payment templates and logistics-specific vendor entry/display. Supplier-only production/price-list fields are hidden and disabled for logistics. 17 targeted tests passed; native and review browser checks exercised template creation, selection, type switching, save/reopen and mobile visibility; review build passed. Not published. No cross-order RO loading or void-payment replacement feature is claimed by this change.

**Historical candidate:** DEC-087/WF-081 supersedes this candidate's logistics-template selector and split Payment Terms Master layout. The verification above applies to that earlier implementation, not the following change.

## Direct logistics partner terms — locally verified 2026-09-26
DEC-087/WF-081 follows the user's instruction to enter logistics partner payment terms on the Supplier master screen itself. The revised local candidate uses the existing Add/Edit vendor form with directly editable `logisticsPaymentTerms` for LOGISTICS vendors; Payment Terms Master exposes supplier templates only. Existing typed templates, legacy IDs and recorded data remain for history. No live migration, logistics payable calculation, supplier payment calculation or issued-document change. Native-server and standalone-review browser checks passed for direct entry, type switching, save/list/reopen and mobile display, including absence of the Logistics master section and template selector; review build passed. Not published. The earlier DEC-086 checks remain historical evidence for that candidate.

**Historical control presentation:** DEC-088/WF-082 supersedes only this candidate's unrestricted logistics text field. The verification above describes DEC-087, not the dropdown revision below.

## Logistics payment terms dropdown — local demo candidate, 2026-09-26
DEC-088/WF-082 keeps payment terms on Supplier master → Add/Edit vendor for LOGISTICS and changes the entry control to a dropdown. Choices cover 100% advance, Against logistics invoice, Before cargo/document release, On delivery, 15/30/45/60 days from logistics invoice and Custom terms. Blank remains not recorded; no agreement is selected automatically. Existing text outside the presets opens as Custom unchanged. The selected agreement is saved as the existing `logisticsPaymentTerms` string; no master collection, migration, payable-date calculation or PO/payment rewrite is introduced. Payment Terms Master remains supplier-only. Fresh native-server and standalone-review browser checks passed for initial blank selection, Custom save/reopen, 30-day preset save/reopen, type switching, mobile visibility and absent logistics template/master controls, without JavaScript errors; review build passed. Prior candidate checks remain historical. Not published.

**Historical Custom entry:** DEC-089/WF-083 supersedes only the Custom choice/input above. Those checks describe DEC-088.

## Preset logistics payment terms — local candidate, 2026-09-26
DEC-089/WF-083 removes Custom terms and its free-text input, retaining the eight presets and blank/not recorded in the same Supplier master dropdown. An existing unlisted agreement remains selected as `Recorded: <existing text>` so unrelated edits preserve it; no new custom entry is offered. The existing string field, vendor commands, permissions, reason, revisions and audit remain; no shared-domain change, migration or payable automation. Native-server and standalone-review browser checks passed for absent Custom controls, blank default, preset selection/save/reopen, type switching and mobile display; review build passed. Refreshed demo confirmed eight preset choices for a new Logistics vendor. Not published.

**2026-09-26 DEC-089 extension:** the confirmed LOGISTICS dropdown list adds `90 days from logistics invoice` and `120 days from logistics invoice`, making ten presets. Blank/not recorded, no Custom entry and existing unlisted-agreement preservation remain unchanged. Values are descriptive only, with no automatic follow-ups or payable-date calculation. Not published; earlier verification above applies to the eight-preset candidate.


## Published and verified — 2026-09-26, DEC-086–089 / WF-080–083

Runtime **602af7d1d5db6488220fc11ef0f6e33aa71e686b** is live at https://purchase.dvjassociates.com, Coolify deployment **uxgduymps8acx4myppbte1o9** finished and HTTPS healthy. This supersedes the local-only publication status of the final payment-terms/vendor changes; superseded intermediate designs remain historical. Supplier Payment Terms Master, type-specific vendor fields, direct ten-choice Logistics payment terms including 90/120 days, no Custom entry, recorded-value preservation and inactive-template safeguards are published.

**298 native tests passed**. Fresh synthetic native-server and standalone-review browser runs verified logistics 90/120-day save/reopen and supplier template creation/revision/deactivation, default assignment, explicit new-PO selection and unchanged historical PO snapshots. Review build passed. [Hosted native tests and build](https://github.com/anandsniper-alt/farminghub-purchase-management/actions/runs/36240951283) passed. **27 read-only live browser checks passed**, with no business-write requests or JavaScript errors. All **90 runtime files** match the commit; existing persistent volume retained.

Fresh consistent **1584-revision, 525,332,480-byte** snapshot was downloaded and checksum verified before pushing. Recovery ZIP **FH_Purchase_Recovery_2026-09-26T12-03-11-218Z_88a630393f63.zip** is **481,314,303 bytes**, SHA-256 `f15dfcecc91c0f3d988f10c2cf2233e29617b91fc2b067ef6e70ee1341948300`. Archive/member checks and isolated candidate startup passed with zero business changes. **Five verified managed ZIPs retained**, one older managed ZIP pruned only after verification. Archives and private evidence remain ignored in main-checkout backups/releases/ and test-output/terms-release/.

Final live revision remains **1584**. Entire workspace, all 3 accounts, 606 uploaded evidence bodies, 1,703 audit rows, one archive and 611 retry receipts match the pre-release snapshot exactly. No test records were created in production. Logistics terms are descriptive only: automatic due dates/follow-ups, combined cross-order/supplier RO loading and the separate voided-payment replacement issue remain outside this release.


## Manual advance workflow prototype — demo only, 2026-09-26

DEC-090 / WF-084 authorizes an isolated interactive prototype under `prototypes/manual-advance/`, using a synthetic USD 50,000 order and local browser state. It demonstrates Manual PO terms with advance percentage/fixed amount defined during Initial Payment Capture, proposed approval, partial payments, supplier acknowledgement and invoice advance application. Balance terms require an explicit demo choice. Manager/Admin approval, partial-payment policy and balance-term alternatives remain proposals; no production approval policy, financial command, master data or live record is changed. Not published and not authorized for publication. See [Manual advance demo](MANUAL_ADVANCE_DEMO.md) for boundaries, calculations and current verification status.


## Manual advance actual-application preview — LOCAL TRIAL ONLY, 2026-09-26

DEC-091 / WF-085 extends review beyond DEC-090's synthetic prototype: local candidate code integrates Manual into actual Supplier Payment Terms Master, PO, Initial Payment Capture, payment/order guidance and approval views using a fresh copied-data workspace. An isolated new SQLite database and loopback-only server are required; retain captured original JSON unchanged and private data/evidence under ignored storage. Existing orders keep their agreement unless explicitly revised through eligible controlled local workflow; do not mass-convert or rewrite historical payments. No production business writes, live proxy, deployment or production-policy approval. Integrated verification remains pending; see [actual-application preview report](MANUAL_ADVANCE_LIVE_DATA_PREVIEW.md).

## 2026-09-26 — Typed supplier payment terms, local candidate
DEC-092/WF-086 replaces the unpublished Manual advance demo. The actual Supplier Payment Terms Master and PO editor now support percentage/fixed first and second advances with final balance; existing payment capture/receipt/void workflows are reused. Full native suite: 307 passed; native and standalone browser save/reopen and mobile checks passed. See VALUE_PAYMENT_TERMS.md. No production data conversion, push or deployment. Historical DEC-090/091 results describe the superseded candidate only.

## 2026-09-26 — Combined RO and correction release candidate
DEC-093/WF-087 completes partial cross-order/multi-supplier RO allocation, pending item filters and linked void-payment replacement. DEC-092 fixed-value terms is included under the current publication request; the discarded Manual prototype remains excluded. Full suite 314 passed before final input/filter refinement; focused seven tests and review build passed after it. Native/review browser checks passed. See RO_LOADING_AND_PAYMENT_CORRECTIONS.md for exact scope/limits; publication and backup verification still pending. The read-only live runtime remains 602af7d at revision1584; no business records were changed.

**Final local release gate, DEC-093:** full suite 314/314 passed; native/review browser, supplier/PO filters and inspected mobile layout passed. Publication blocked by missing deployment authentication (dashboard signed out; SSH key unavailable). No push, deployment or fresh recovery ZIP claimed. Preserve interactive trial edits; do not restore the original capture over them. See RO_LOADING_AND_PAYMENT_CORRECTIONS.md.

**Publication verified, 2026-09-26 — DEC-092/093:** Release `3ba808f7978be0ce8d3cdc3af84e569cafa294a0` is published. Fixed/percentage/balance supplier terms, combined RO loading, supplier/PO pending filters and traced void replacement are available. 314 native tests, server/review browser scenarios, hosted CI and 22 read-only live checks passed. Backup, isolated restore and preservation gates passed; operational evidence remains private. Supersedes the publication blocker above. Scope and limitations: RO_LOADING_AND_PAYMENT_CORRECTIONS.md.


## 2026-09-26 — Unpaid milestone revocation, local candidate
DEC-094/WF-088 adds a reasoned Revoke approval action with active-payment protection and retained history. 13 focused native tests and native/standalone desktop/mobile browser checks passed; review build generated. No deployment or live mutation. Existing production revision scoping already makes earlier PO-revision approvals inactive.


**Publication verified — 2026-09-26 (DEC-094 / WF-088):** Revoke approval is live in release `ab20645c19976b963872d98c5103467d2232fd31`. 318 native tests, isolated server/review browser scenarios, hosted CI and 17 read-only live checks passed. Required reason, mobile layout and retained history verified. Backup/isolated restore and data-preservation release gates passed; detailed operational evidence remains private. No existing approval or payment was changed. This supersedes the local-only status above.


### Local candidate — dedicated Loading section (2026-09-26, DEC-095 / WF-089)
LAE Import now has a Loading sidebar entry and #/loading page containing the existing combined RO creation, supplier/PO pending-item filters and RO groups. Shipping & freight retains tracking/rates/trends. Existing eligibility and business controls are unchanged. Built and verified in local server/review modes; not yet published.


**Publication verified — 2026-09-26 (DEC-095 / WF-089):** The dedicated Loading section is live at release `3ded6093da6ad079ba7c696917017fa71e06b5ef`. Open Order Management > LAE Import > Loading for combined RO creation and pending items by supplier/PO. Shipping & freight retains tracking, rates and trends. 318 native tests, server/review browser scenarios and 18 read-only live checks passed. A fresh downloaded recovery ZIP passed archive and isolated-restore verification; the five newest verified ZIPs were retained. Business records were preserved. Existing eligibility, QC, payment and authorization rules remain unchanged. This supersedes the local-only status above. Detailed backup and deployment evidence remains private.


### Local demo candidate — item-selected loading plans (2026-09-26, DEC-096 / WF-090)
Loading plan replaces immediate combined-RO creation. Three modes, dependent supplier/PO choices, item checkboxes, partial quantities, separate saved-plan/RO assignment and disjoint quantity stages are implemented locally. 323 native tests and server/review browser flows passed. Live retains DEC-095; this candidate has not been pushed or deployed.


### 2026-09-26 — Tasks and overview local candidate (DEC-097 / WF-091)
Added supplier/PO/status/owner/date filters, sorting, brand-wise short item summaries, daily plan/completion/pending report and user-approved on-time follow-up rating with separate audit effort log. Overview cards and pipeline groups navigate to matching filtered lists. Reuses existing write commands and scoped data; no migration or live release. Previous Loading-plan demo remains local. Verification: 327 native tests passed, including four reporting tests; isolated server/review browser flows cover filtering, sorting, completion, adding a plan, metric drill-downs, browser Back/reload and mobile. Evidence remains in ignored test-output/task-overview/.


**Publication authorized — 2026-09-27:** User approved publication of the reviewed Loading plan and Tasks/overview changes (DEC-096/097, WF-090/091). Release remains gated by fresh downloaded recovery ZIP, isolated restore and live verification; authorization is not a claim of completed deployment.


**Publication verified — 2026-09-27 (DEC-096/097, WF-090/091):** User-approved Loading plan and Tasks/overview changes are live at release `9433f25934544ea0b1ec2ffaf5cf0b1a6feae605`; Coolify deployment `br36titd2jnw9dyqthor42tb` finished and the container is running/healthy. Three loading modes, supplier-dependent PO selection, item ticks/partial quantities and later RO assignment are published. Tasks now include supplier/PO/status sorting and filters, brand item summaries, daily plan/completion/pending counts and the approved on-time rating with separate effort history. Overview cards and pipeline bars open matching filtered lists. This supersedes the earlier local-only candidate status. 327 native tests, both isolated server/review browser suites and 35 final read-only live checks passed, with no JavaScript errors or business-write requests. All 93 runtime files match the tested commit. A fresh 481,597,946-byte downloaded recovery ZIP passed checksum/archive/isolated-startup checks; five verified ZIPs remain. Workspace revision 1635, accounts, evidence bodies, audit history, archives and retry receipts are unchanged. No demo records or historical shipment repairs were published. Private verification remains in ignored test-output/loading-task-release/ and recovery ZIPs in the main checkout backups/releases/.


### 2026-09-29 — Design reference adopted (DEC-098 / WF-092)
User-supplied APPLE_HIG_RULEBOOK.md is retained unchanged and linked from project instructions with web-specific APPLE_HIG_APPLICATION.md. Future UI work follows applicable rules while preserving approved branding and business behavior. No runtime change, UI compliance claim or live deployment in this adoption.

### 2026-09-29 — HIG shared-interface revision (DEC-099 / WF-093)
Local candidate in test-output/domestic-bom: screen-only Minimal styling and web/theme.mjs enhancements for labels, keyboard tables, skip link, modal focus/background isolation, error focus and unsaved-dialog recovery. Rebuilt standalone review. No domain, database or live-site change. Verification and review boundaries are recorded in HIG_UI_REVIEW.md; publication remains separate.

### 2026-09-29 — GSAP motion (DEC-100 / WF-094)
The active test-output/domestic-bom candidate bundles GSAP 3.15.0 locally for page/dialog/disclosure transitions, with reduced-motion and context cleanup. Runtime static map, HTML and standalone build include the same pinned core asset. No npm runtime dependency, domain edits or live publication. See GSAP_MOTION.md.


**Publication authorized — 2026-09-29:** User approved the HIG shared UI and GSAP changes (DEC-098–100 / WF-092–094). Publication is gated by a fresh downloaded recovery ZIP, isolated restore and live verification.


**Publication verified — 2026-09-29 (DEC-098–100 / WF-092–094):** User-approved HIG shared UI and GSAP motion are live at runtime `5364d367ca105d7a050775059e40cf1b0bf3c3b5`, Coolify deployment `d7xr6vufzotoxydcac5yypsj` (finished; running:healthy). This supersedes local-only publication statements for these changes. Clearer shared typography/spacing/contrast, responsive controls, accessible labels/table regions, keyboard dialog focus, unsaved-entry protection and locally bundled GSAP 3.15.0 with reduced-motion cleanup are published. 327 native tests, 126 authenticated-server/standalone HIG browser checks, existing loading/task workflow checks, hosted CI and 41 read-only live checks passed. Desktop/mobile live screenshots were captured; Tasks desktop was visually inspected. All 95 running source files match the tested commit. The fresh 481,606,404-byte downloaded recovery ZIP passed checksums, archive integrity and isolated candidate startup; five verified ZIPs retained. Entire workspace revision 1635, accounts, uploaded file bodies, audit, archives and retry receipts match the pre-release snapshot exactly. No business writes, database migrations or demo records were published. This is not an exhaustive accessibility certification; the limits in HIG_UI_REVIEW.md remain. Evidence: ignored test-output/hig-release/; recovery ZIPs: main checkout backups/releases/.


### Permanent rulebook — 2026-09-29 (DEC-101 / WF-095)
User-confirmed documentation standard: [UI_UX_RULEBOOK.md](standards/UI_UX_RULEBOOK.md) applies to future modules and UI changes. Consolidates existing approved HIG/Minimal/GSAP/recovery behavior and dated lessons; no runtime, business policy or live-site change in this documentation cycle.


### Implements integration candidate - 2026-10-01
Implemented online /implements/ module, isolated SQLite aggregate/events and authenticated exports, reusing main login and scope. Imports the real reviewed workspace separately from source deployment. Local verification passed; do not infer live publication from this candidate note. Review PO documents are not formally issued supplier orders. [Release evidence and limitations](IMPLEMENTS_RELEASE.md) records final publication separately.


**Publication verified - 2026-10-01 (DEC-103 / WF-097):** Implements purchasing is live at runtime `4217df4e2adbb15f0f50b2572d57a6f45ce50bd0`, deployment `sbnthqs1aw7xjr6lzhcdescc`, healthy. The actual reviewed workspace is online at module revision 1; no demo plans/orders were imported. Main workspace revision 1859 and all 36 existing orders are unchanged. Live assets/data/export/browser checks passed. The user-requested post-release full recovery ZIP passed checksum/archive/isolated startup verification with all nine tables preserved; five verified archives retained privately. Supersedes candidate-only status. [Full release evidence](IMPLEMENTS_RELEASE.md).


### Implements navigation correction - 2026-10-02 (DEC-104 / WF-098)
Shared sidebar, logo home destination, breadcrumbs, module switching and whole-card links implemented. Module-local settings remain separate from global Users & settings. Actual BOMs, purchase prices and common additional costs are untouched. Current verification/publication status: [navigation release evidence](IMPLEMENTS_NAVIGATION_RELEASE.md).


**Navigation publication verified - 2026-10-02 (DEC-104 / WF-098):** Runtime `5dc831e30df691a8508abe399e8a5765879566ff` is live and healthy. Shared logo/home/sidebar/icon/card navigation passed live browser checks; 334 tests passed. All checked assets match, Implements revision 2 and main revision 1859/36 orders are unchanged, and fresh pre-release recovery/retention passed. [Release evidence](IMPLEMENTS_NAVIGATION_RELEASE.md).

**PTO implementation — 2026-10-02:** Transport-inclusive BOM/MRP/PO pricing and destination-PTO preservation on model-copy are locally verified (12 scoped tests and isolated export/browser checks). The reviewed 187-model data update awaits the publication record in [PTO release](IMPLEMENTS_PTO_PRICING.md). Other module baselines remain unchanged.

**PTO live baseline — 2026-10-02:** DEC-105 / WF-099 is published at runtime 644b0e8 and Implements revision 3; all 187 allocations and three prices verified. Actual Tally codes are flagged. Main revision 1859/36 orders and unrelated data are unchanged. [Release evidence](IMPLEMENTS_PTO_PRICING.md).


## Implements oil/grease update - 2026-10-02 (DEC-107 / WF-101)

Scoped candidate restores old consumable quantities for 16 matched active BOMs, with S4.V20 oil/grease PPM pending. Gandhaar 184.62/ltr default, ENI 179/ltr alternative, grease 258.75/kg landed. Item Master 154 parts / 137 priced; active BOMs 17 and catalogue 187 unchanged. Kg/ltr quantities retain 3 decimal precision in BOM, stock, monthly MRP, buffers/extras and supplier POs; pcs remain integer. Sixteen scoped regression tests and native export/isolated browser checks passed. Release/live evidence is maintained in [lubricant release report](IMPLEMENTS_LUBRICANTS.md).


**Lubricants publication verified - 2026-10-02 (DEC-107 / WF-101):** Runtime `ff31c40` is healthy; Implements revision 4 retains 187 models/17 active BOMs, with 16 old consumption matches and S4.V20 quantities pending. All 86 checked assets match. Prior module records and main revision 1859/36 orders preserved. [Evidence](IMPLEMENTS_LUBRICANTS.md).


## 2026-10-02 RO costing local addition — DEC-106 / WF-100

New shared-shell LAE Import RO costings page: invoice/expense workings before GST, separate AI/Suresh conversions, exact RO archive with authenticated evidence, pending flags, reasoned versions, atomic private imports and pagination. Per-RO SQLite resources preserve main/Implements data. Thirty current refresh records and 473 files are imported and hash verified in local ignored storage; final rates remain pending because actual payment/expense coverage is incomplete. Both server/review browser modes checked. This addition is not published; runtime 644b0e8 remains the last verified live application. See RO_COSTINGS.md.


**RO costings publication verified — 2026-10-02 (DEC-106 / WF-100):** Runtime `f1acbb2`, deployment `bm0xltjw7mcmvjvyn1ysf5ji`, healthy. Thirty reviewed ROs and 473 original documents imported through scoped authenticated APIs; all source values and document hashes verified. Only Commercial Invoice, forwarding-agent bills from Yasuda/World Gates/Future Consol, and inward/main BOE appear as important documents. Verified proformas remain provisional and missing actual conversions remain pending. Fresh downloaded recovery ZIP, original/candidate isolated restore and retention of five backups passed. Main purchasing unchanged; concurrent Implements review updates preserved. See [release evidence](RO_COSTINGS_RELEASE.md). Supersedes candidate-only publication status.


**S4.V20 oil estimate confirmed - 2026-10-02 (DEC-107 / WF-101 follow-up):** User directed use of the average of other models. Live revision 5 sets oil PPM to 8 ltr/machine: unweighted mean of 16 other active model oil PPM, 128/16=8. Cost at Gandhaar 184.62/ltr is 1476.96 per machine. Keep source PPM null and the existing oil flag as Estimated - review later; append prior model revision and server audit. Grease remains pending. Reread and preservation checks passed; main revision 1859/36 orders and all unrelated module records unchanged. This is a data-only edit through the existing authenticated API; no runtime release or deployment.


**New BOM PPM authority confirmed - 2026-10-02 (DEC-107 / WF-101 follow-up):** Use FINAL PURCHASE INTENT.xlsx / Purchase intend quantities by default, retaining all explicit model/item exceptions. Fresh source-cell comparison verified 1,146 linked PPM entries: 1,140 match new and six match confirmed Emperor gasket/bolt exceptions; no unconfirmed mismatch. Keep confirmed Emperor exclusions, syntax fabrication, PTO and old-source lubricant consumption/estimated S4.V20 oil unchanged. Live Implements revision 6 consolidates 1,022 model-wise review records (uncertain mappings are not all errors), links all 64 blank active-BOM PPM to open flags, and resolves 13 previously open lubricant/PTO omissions already restored. Old/master/new source values are preserved; blank remains pending, zero excludes. All 187 model records, quantities, weights, prices, costs, stock, plans, orders and main purchasing revision 1859/36 orders are unchanged. Existing Review flags download remains the review register. Authenticated data-only edit with fresh before-state, optimistic revision, append-only audit, reread, unchanged costing/MRP and main-state equality verification; no runtime deployment.


**Sticker split applied - 2026-10-02 (DEC-108 / WF-102):** User confirmed 1 common warning sticker set, 1 brand sticker set matching the model series, and 1 common name plate per machine. Applied to all 187 models; five distinct brand master items plus one common warning item added. Legacy combined kit retained for history, removed from active BOM use; prices, suppliers and actual IMP/Tally codes remain pending and flagged per model. Live revision 7 saved and reread; prior model/item histories, other quantities, fabrication, prices and known cost totals retained. Only 17 models still have active BOMs; remaining catalogue BOMs stay pending. Isolated MRP verifies common-item aggregation and separate series brand demand. Main purchasing revision 1859/36 orders unchanged. No runtime deployment. See [allocation and verification](IMPLEMENTS_STICKER_SETS.md).


**Sticker/name plate prices confirmed - 2026-10-02 (DEC-108 / WF-102 follow-up):** Live Implements revision 8 stores user base quotes with transport included once: warning 49 +5%=51.45; Leader45 +5%=47.25; Emperor47 +5%=49.35; Deltavator65 +5%=68.25; Minister56 +5%=58.80; Bananovator70 +5%=73.50; common name plate70 +2%=71.40. All quantities remain 1 per machine. Previous price entries retained in append-only histories; supplier and actual IMP/Tally codes remain pending in 561 model/item flags. Shared costing and isolated MRP verify the same landed rates, with every model's known cost increasing only by its warning + matching brand + common name plate total. No other prices, BOMs, fabrication, plans, stock, orders or model histories changed; main revision1859/36 orders and whole-state hash retained. Fresh before-state, optimistic save, server audit and reread passed. Data-only edit; no runtime deployment.


**Current costing totals and warnings - 2026-10-02 (DEC-109 / WF-103):** User requested the current calculated totals and then warning signs only for missing inputs. Model register and detail cards now show numeric calculated parts, fabrication, other charges and current total, with accessible warning icons. Register warning links and the detail warning open the missing-cost-input filter. Unknown line amounts remain null; full verified model cost, selling-price readiness and margins retain their existing completion requirements. Downloads distinguish numeric current calculated totals from complete cost and retain missing-input counts. No business data or shared calculations change. Verification: 17 relevant Implements/consumables/PTO/RO tests passed; keyboard warning navigation isolated browser passed; native authoritative Excel export matched all 17 models; review build passed. Fresh running-source recovery ZIP, checksum, CRC, isolated startup and equality of all 14 restored tables passed; retained five verified archives. Publication pending final deployment verification. See [current total display](IMPLEMENTS_CURRENT_TOTALS.md).

**DEC-109 / WF-103 publication verified - 2026-10-02:** Runtime `19d10a44cdc970902b7b93047e6f2c1b484c9960` is live; Coolify deployment `14pcp6m9tikz2oxjf1i5sor5` finished with healthy rolling update. Live numeric totals and warning-to-missing-input navigation verified read-only. S3.V14 current calculation: parts36705.22 + fabrication26490.37 + other5000 =68195.59 INR; two unknown PPM stay excluded and flagged. Four served assets match the release. Main whole-state hash retained at revision1859 /36 orders; Implements whole-state retained at revision8 /187 models /160 items; all30 RO record payloads/revisions and473 document identities/hashes/sizes match the fresh recovery copy. No business edits or deployment-setting changes. Verified recovery archive and five-archive retention complete. This supersedes the candidate-only publication status above. Evidence remains private under ignored test-output/current-cost.

### 2026-10-02 — Production BOM & Syntax (DEC-110 / WF-104)

A separate authenticated /bom/ module is implemented and locally verified. Production Reviewer with BOM_MANAGEMENT can inspect shared model syntax, physical PPM, segments, fabrication weights and technical flags, submit corrections and record checks. Financial scopes/data/exports are server-denied for that role. Corrections await Admin/scoped Manager approval by default and preserve existing commercial data. Review pages are bounded to100 records. No live staff account grants or source business data were changed. Publication verification pending. [Full module contract](BOM_SYNTAX_MANAGEMENT.md).


**DEC-110 / WF-104 publication verified — 2026-10-02:** BOM & Syntax is live at `/bom/`, runtime `1c7dd7337e8a2163b2f7b6e5f3929c900effcde2`, Coolify deployment `qm72hnfrzoh1yxsjj8a84sly`. Rolling health passed on attempt 1; no hosting settings changed. The server technical projection, eight served assets, authenticated technical CSV and unauthenticated denial passed live checks. Browser verified model filtering, S2.V58 component identities/PPM, cost-free syntax register and clickable Farming Hub home/module entry, without console warnings/errors. Synthetic checking/approval and production-role denial were verified in isolation; no live staff grants or checking records were created. Whole main state remained revision 1859 /36 orders and Implements state revision 8 /187 models /160 items, with exact pre-release hashes. All 30 RO payloads/revisions and 473 document identities/hashes/sizes also match the fresh recovery snapshot. The full 356-test suite passed. Fresh recovery archive CRC/member checksums, original/candidate isolated restores and five-archive retention completed before release. This supersedes publication-pending statements for DEC-110/WF-104. Evidence and screenshots remain private under ignored `test-output/bom-management/`.


### 2026-10-02 ? Production & Stock candidate (DEC-111 / WF-105)

Native `/production/` adds cost-free production batches, shared component/fabricated-set stock, exact-once deduction, monthly open-demand integration, finished stock, serial dispatch/return and audited manager reversal. Production Operator is technically restricted to this module and BOM & Syntax; existing users unchanged. Actual models/BOMs/prices retained. Local browser fixture uses clearly separate synthetic stock only. Missing PPM stays pending; whole-batch completion only; defective-material wording remains unconfirmed. Fresh running-source recovery ZIP passed CRC/member SHA256 and original/candidate isolated restore with all 16 existing tables identical and four new tables empty; five verified archives retained. Full regression and live status are established by the later publication entry. Contract: [Production & Stock](PRODUCTION_STOCK_MANAGEMENT.md).


**DEC-111 / WF-105 candidate verification ? 2026-10-02:** Complete native regression: 365 tests passed, zero failures/cancellations/skips. Focused production recheck: eight passed, including exact-once material issue/completion, atomic duplicate-serial failure, histories, current permissions, MRP and CSV/cursor bounds. Standalone review build and native bundle-contract checks passed; direct local-file browser review was unavailable under the browser URL policy. Authenticated isolated browser verified actual model BOMs with synthetic stock, stage history, unsaved-entry guard, serial dispatch and mobile drawer/internal scrolling. Final theme hook fixed and navigation reread without new console errors. Recovery/retention and live unchanged-state preflight passed. No synthetic fixture or private backup is committed. Publication still requires exact runtime/live checks.


**DEC-111 / WF-105 publication verified ? 2026-10-02:** Production & Stock is live at `/production/`, runtime `80f1d4077bfca1938549f0a106b740948c2d9f63`, Coolify deployment `ackxryduwq4lxhvy1rez0cjt`. Rolling health passed on attempt 1; existing hosting settings/volume retained. All 365 regression tests passed and the standalone build passed. Twelve browser-served assets match the release; the server-only production rules file is deliberately not a static route (the initial verification URL was corrected). Live technical APIs, stock CSV and unauthenticated denial passed. Production batch/unit/movement registers remain empty, with no demo import or staff grants. Whole main state stayed revision1859 /36 orders and Implements revision8 /187 models /160 parts, with exact pre-release hashes and physical balances. All30 RO payloads/revisions and473 document identities/hashes/sizes match the fresh recovery snapshot. Browser verified all17 active-BOM model choices, clickable Farming Hub home/return module entry and production dashboard without console warnings/errors; no live transaction was posted. Fresh recovery ZIP original/candidate restore, CRC/member checksums and five-archive retention passed before publishing. This supersedes publication-pending statuses for DEC-111/WF-105. Isolated tests and live evidence remain private in ignored test-output/production-management. Defective-material policy remains unconfirmed.


**2026-10-02 / DEC-112 candidate:** The home screen groups modules by division. LAE contains Order Management and Vendor Management; Implements contains Rotavator purchasing, BOM & Syntax and Production & Stock. Role/scope filters are retained. Division routes are `#/division/lae` and `#/division/implements`; standalone module routes remain unchanged. Publication verification pending.


**DEC-112 / WF-106 publication verified - 2026-10-02:** Runtime `4115898fce6e555c2e531978b7e25399456c968f` is live; Coolify deployment `wokm8wjbxlp5hxjxerfwxqi1` completed with rolling health on attempt 1. Home and division hubs verified in the live browser, with no warning/error logs. Shared parent breadcrumbs and grouped selectors preserve existing standalone module URLs. Eleven targeted navigation/build checks and the standalone review build passed; isolated mobile and production-role flows passed. Twelve live assets match the release. Whole main state remained revision1859 /36 orders and Implements revision8 /187 models /160 parts with exact pre-release hashes; physical balances and empty production registers retained. All30 RO payloads/revisions and473 document identities/hashes/sizes match the fresh recovery snapshot. Original/candidate restore retained all19 existing tables unchanged. Recovery ZIP CRC/member checksums and canonical five-archive retention passed before release; verification receipts were repaired and reread after a local writer failure. Existing hosting settings and staff grants unchanged. This supersedes candidate publication-pending status. Evidence remains private in ignored `test-output/division-navigation/`.
**Implements supplier candidate — 2026-10-06, DEC-113 / WF-107:** Locally implemented supplier register/detail, reasoned contact/status edits, supplier-item codes, downloadable registers, Item Master/Purchase prices shortcuts, cost-free BOM identification images with enlargement and pictured PDF/Excel POs. New order identity snapshots include vendor codes/photos; old PO payloads remain intact. Local native/browser/export verification passed. Live publication and recovery gate verification are recorded separately; this candidate does not supersede runtime `4115898fce6e555c2e531978b7e25399456c968f`. See [contract](IMPLEMENTS_SUPPLIERS.md).


**2026-10-07 local demo extension — DEC-114 / WF-108:** Implements PO approval/issue/cancellation/closure, internal delivery acknowledgment with atomic stock addition, delivery pipeline/incoming visibility, dated supplier quote comparison and working-price selection implemented. No GRN. Production supports partial completions/serials and legacy full-issued batches. Price analysis adds GST-configured user margin, backward target cost and old/new saved cost bridges. Reviewed data remains in the existing separate demo database; no live data or staff changes. Source is locally modified, not published. [Contract](IMPLEMENTS_PROCUREMENT_LIFECYCLE.md).

**Publication verified — 2026-10-07, DEC-113/114 · WF-107/108:** Final runtime0d00f0494c99891e618eca4b739deba82810f6bb is live at purchase.dvjassociates.com. Coolify oz9yiexawvjb8d8blbdfeb8d completed; rolling health passed on attempt1. Exact-commit hosted CI passed. All381 original regression tests passed; the final scoped17 tests include the additional issued/part-completed dashboard-filter guard. Review build passed. Fourteen protected served assets match the final commit; live pictured PO PDF, stock CSV and unauthenticated denial passed. Read-only browser verified pipeline/PO next actions, quotations, forward/backward analysis, suppliers, cost-free S2.V58 imagery and the corrected open-production route, without runtime warnings/errors. Existing12 review POs start as Draft; none were automatically approved/issued or acknowledged.

The main1861 and Implements17 whole states remain exactly equal to pre-release:187 models,160 purchased items,17 suppliers,12 saved Implements POs, existing rates/BOMs/plans/stock retained. Technical/production data is unchanged across the final deployment. Initial post-release SQLite comparison preserved all19 protected tables (sessions excluded for login/logout); final running/candidate restored-copy startup preserved all20 tables. Existing accounts, evidence, audits, RO records/documents and retry receipts were not migrated or seeded. No live business transaction, demonstration record or permission grant was posted. Fresh matching-source recovery archives passed server/member hashes, CRC, integrity/foreign keys and extracted/original/candidate restores; eight verified private archives retained, no deletion. Current volume/domain/port/single instance retained. This supersedes all preceding pending-publication statements for these decisions. Defective-material policy and further sales approval/effective-date/discount/actual-variance modules remain unconfirmed future work. Private evidence stays in ignored test-output/procurement-release-2026-10-07/.


**2026-10-07 SKU finalisation candidate (DEC-115 / WF-109):** Shared syntax-sheet status, clickable counts and consistent model filters are implemented and locally verified. Historical data, financial calculations and staff permissions are unchanged. Publication verification pending. [Contract](IMPLEMENTS_SKU_FINALISATION.md).


### Production audit - 2026-10-07

WF-111 Production audit candidate: production-only preview/serial/consumption-display/date/export/retry/error-recovery fixes implemented. Nineteen production/retry tests and full397 regressions passed; isolated synthetic browser flows verified. True mobile viewport verification unavailable in the current browser; no mobile pass claimed. Publication status follows the audit report. No live BOM or production writes performed.
# Stores candidate — 2026-10-08 (DEC-117 / WF-112)

Production now has a daily segment pick list, separate segment posting, staged MRP credits and dated issue reporting. Existing cost-free access, master BOMs and direct completion are preserved. Locally verified405 regressions,27 production/retry checks, review build and isolated browser flows including narrow-screen shortages. No live demonstrations. Publication verification is recorded separately in [Stores contract](STORES_MATERIAL_ISSUE.md).
## User-access presentation candidate — 2026-10-08

DEC-118/WF-113 aligns the shared Settings/VMS user-access matrix and account dialogs using the adopted HIG and UI rulebooks. Existing roles, scopes, credentials and account workflows retain their behavior. Read-only synthetic desktop/390px phone and standalone checks passed with20 focused native tests; publication pending separate recovery/CI/live verification. [Contract](USER_ACCESS_LAYOUT.md).




**2026-10-08 local RO candidate — DEC-119 / WF-114:** Separate worksheet AI/Suresh comparison, protected essential Drive references/source library, safe bounded imports and on-demand embedded previews extend the existing RO module. Existing actual records and later main features remain intact. Local scoped native/build/server-review browser checks passed; no live publication or import claimed. See RO_WORKSHEET_COMPARISON.md.


### RO Received Cost item references — 2026-10-08 local candidate
DEC-119 / WF-114 follow-up implements protected per-RO purchase item lines, before-GST derived unit/line prices, separate source/conversion statuses, lower cost workings and existing supporting document links. 25 focused native tests and server/standalone browser checks passed, including mobile widths and preserved actuals. No private dataset is bundled and no production publication is implied. See RO_COSTINGS.md for the bounded schema and cost-precedence contract.

**2026-10-08 RO publication verified:** Release `7407f46afeca0e17dc7e3c94a1166c9b23f6bb62` passed hosted CI, live health and served-asset checks. All 295 exact RO records, 1,068 purchase item lines and 592 private Drive associations were read back against the approved data; 473 existing local attachments and main/Implements/BOM/production/accounts were preserved. The live RO register and item view were inspected, and an authorized private commercial-invoice preview displayed inside the page. Source and recovery evidence remains private. This supersedes the preceding RO candidate-only status; missing item details and actual inputs retain their pending status.

**2026-10-08 concise RO view:** User requests a shorter default screen with item details, costs, expenses and component contributions, without explanatory paragraphs. Saved source/workings remain available on demand. See RO_COSTINGS.md; the subsequent UI release requires its own tests and recovery/live-preservation verification.

**2026-10-09 Landing Prices candidate — DEC-121 / WF-116:** Read-only LAE purchase line register with inward-date/supplier/product/brand/unit/status filters, search, sorting and full-filter quantity-weighted USD/INR totals. Exact RO links retain existing detail/workings/documents. Optional source-backed line dates/brands preserve historical identity. No financial rewrite, stock import or new holding charges. Verification and publication pending; see [contract](LANDING_PRICES.md).

**2026-10-09 Landing Prices implementation checked:** Excel/PDF export of the complete filtered selection, with the same weighted footer, is implemented. 448 regressions, final 17 focused checks, both standalone builds and browser/export inspection passed. Fresh recovery and reviewed source-metadata rehearsal passed. Publication remains separately verified; see LANDING_PRICES.md.


## Connected loading workspace — 2026-10-11
Loading now uses Supplier → Purchase orders → Items, with editable partial quantities and preserved draft choices. Saved plans and historic shipments appear in one stage-filtered list; Open flow connects the original POs, current shipping controls and existing costing/evidence. Original purchase commitments and financial history remain on their POs. Grouping relies on explicit stored group IDs and performs no data migration. Existing India-port arrivals remain arrivals; the separate proposed FTWZ closure and revised reconciliation model are not activated by this UI change. See DEC-128 / WF-123.


## 2026-10-13 — Utility price workings candidate
Vendor/category/product filters, item/batch/barcode costing trace and durable review remarks are implemented under `/price-workings/`. Source evidence and final release status: [Utility price workings](UTILITY_PRICE_WORKINGS.md). This entry alone does not assert live publication.


### Navigation scope repair — DEC-135 / WF-130
Candidate: scope-filtered LAE cards/categories/VMS, removal of the obsolete Utility pending category, bookmarked-view guard, and complete navigation scopes in BOM/Production/Planning responses. Existing account grants and module permissions are unchanged. See Utility contract for validation and later production status.


## Utility closing-stock candidate — 2026-10-13
DEC-136 / WF-131 replaces the Utility default view with supplier -> SKU -> dated purchase/inward batch -> positive barcode closing stock, quantity-weighted prices, every-column server filtering/sorting and a full-width screen. SKU/batch remarks retain inherited scope and exact append-only member audit records. Cutoffs, missing-source limits and the module-only 13–19 October backup/repeated-testing exception are defined in [Utility price workings](UTILITY_PRICE_WORKINGS.md). Candidate is not live until publication is separately verified.

## 2026-10-14 LAE Sales Analytics empty workspace
DEC-137/WF-132 adds an empty, scope-aware analytics workspace under LAE Division. No business data is loaded and no new API/schema/write flow is introduced. See LAE_SALES_ANALYTICS.md for source boundaries and publication status.


Publication verified on 14 October 2026: the empty workspace is live at `/#/lae-sales-analytics`, runtime `5192c246c4b599c039e655e6c643a8fc8aeb4ed8`. All 597 native tests and exact-commit CI passed. Production health, four served assets, authentication boundary and seven desktop/mobile browser checks passed with no page errors or business-write requests. Main purchasing, Implements, BOM and Production fingerprints are unchanged. The fresh recovery ZIP and isolated running/candidate restores preserved all 34 tables; two verified recovery archives are retained. No analytics data was imported and no schema or data migration was introduced. This supersedes the publication-pending status above.


## 2026-10-17 — Current stock costing candidate
DEC-140/WF-135 adds a protected LAE model/warehouse/barcode view with original purchased landing cost, revised interest/rent/duty components, weighted averages and filtered Excel/PDF downloads. Approved dated source snapshots are immutable and imported separately from purchase/RO records. The standalone review is empty by design. See [module contract](LAE_CURRENT_STOCK_COSTING.md) for financial semantics, access and scale limits. Local source reconciliation and 615 native tests passed; production release and source import must be verified separately.


## 2026-10-17 — Import RO summary candidate
DEC-141/WF-136 adds purchase RO beside barcodes, distinct import-batch counts in selected/model summaries, a per-RO stock breakdown and matching Excel/PDF summaries. The original stock module was verified live at 286156bb4dd9eca68c6bc8be422566191831767e. This extension changes derived presentation only; publication is verified separately.


## 2026-10-17 — Stock Aging candidate
DEC-142/WF-137 adds a scoped, read-only product aging table and model popup under LAE Division. The current stock snapshot and original financial fields remain unchanged. Inclusive day bands and pending-date coverage use [the aging contract](LAE_STOCK_AGING.md). Implementation, local verification and production publication are separate gates; the previously verified stock release is c0726d6be4c75be5724ca51cc66a80ffdf1f791a.

Local verification: 624 native tests passed, followed by the affected date-lookup checks for unsupported legacy RO identities. The review build and concatenated JavaScript syntax pass. Desktop/mobile native UI and popup Escape/focus return were checked. Independent calendar-day and decimal-quantity reconciliation covers all 16,187 source rows and all model/bucket totals. At the 2026-09-30 snapshot, import aging has 50 date-pending rows / 4,947 net pcs; exact purchase inward dates support 115 otherwise undated source rows. These are dated source findings, not proof of future inventory or publication.


## Reviewed purchase corrections — 2026-10-17 candidate (DEC-143 / WF-138)
Software-only integration extends current live stock/aging and FX evidence with per-item cost centres, stable PO forms/revision printing, explicit optional CI settlement, separate workflow progress, bounded on-demand previews, loading exports and saved arrival-cost Excel output. Legacy records and payment rules are preserved. Unverified supplier alias mappings, company address/contact additions and test supplier defaults are excluded. Currency-entry and costing reconciliation notices identify values needing review without changing financial data. Local test transactions are excluded from publication. Standalone review modules retain private scope and bundle local dynamic dependencies separately from the hosted app. Current release status and evidence are verified separately; historical test counts are not acceptance evidence for this candidate.

**Publication verified — 2026-10-17 (DEC-143 / WF-138):** approved software corrections are live at runtime `5f9e60d453738443f7bd6081bc74476466a0f189`. Exact-commit CI, 739 native tests, 7 analytics tests, server/review browser checks and an 11-page issued-PO print check passed. All 214 changed browser assets match the commit; 27 read-only live browser checks passed without runtime errors or business-write attempts. Fresh recovery ZIP and isolated original/candidate startup checks preserved all 38 tables. Post-release comparison preserved all 37 protected tables exactly at workspace revision 1970; only authentication sessions changed. No local test orders, amendments, payments, evidence, supplier defaults or reference counters were imported. Existing stock/aging and separate analytics remain intact. This supersedes candidate/publication-pending status for DEC-143/WF-138 above. Detailed backup and verification artifacts remain private.


## RO supplier dropdown cleanup — local candidate, 2026-10-17 (DEC-144 / WF-139)

MODULE-SPECIFIC: RO supplier filtering groups punctuation/conjunction variants and an explicit registry of document-supported aliases. The shortened Dongfanghong name on RO 5260 is user-confirmed. Similar unverified names remain separate. The shared resolver applies before counting/pagination in server and standalone modes and also applies to finalized PO filtering. Historical supplier labels, vendor IDs and financial records remain unchanged. No fuzzy/prefix inference or data migration. Existing native select and brand styling are preserved (UI-01 / semantic native controls).

Locally verified: 70 relevant native tests; read-only reconciliation of 297 snapshot ROs from 83 prior names into 34 options with exact population unions; server/standalone browser filter and reset checks at 1440px and 390px; standalone build and browser boot. Independent alias review found no collisions. Detailed evidence and source mappings remain private. Publication is pending explicit user approval and the existing fresh backup/restore/release checks; no new live change is implied.

User approved this supplier cleanup for live on 2026-10-17. Full local regression passed: 743 native tests and 7 analytics tests. Publication remains subject to fresh backup/restore, exact-commit CI and live preservation checks.


**Publication verified — 2026-10-17 (DEC-144 / WF-139):** approved supplier dropdown cleanup is live at runtime `7d24d62bad685b23dcbd0ce2be2aa02d8b16c083`. The 83 recorded name variants resolve to 34 supplier options across 297 ROs, including user-confirmed RO 5260. Exact-commit CI, 743 native tests, 7 analytics tests, server/standalone checks and 34 read-only live browser checks passed. Every supplier filter returned its exact expected RO population. Both changed served modules match the commit. Fresh full recovery ZIP and original/candidate isolated restores passed with all 38 tables preserved. Post-release verification preserved all 37 protected tables exactly at workspace revision 1970; only authentication sessions changed. Historical labels, vendor IDs, financial values, evidence and reference counters remain unchanged. No business-data rewrite or local-data import occurred. This supersedes publication-pending status above; private backup and verification artifacts remain local.


### 2026-10-24 — Native LAE payment planner, local candidate
DEC-145 / WF-140 adds a lazy payment-planning screen, bounded scoped report and audited monthly forecast-rate/planned-date commands. It uses only PMS records; no Excel dependency or business-record import. Existing payment gates, order data, bank remittances and actual FX remain authoritative. Source and local verification are complete for the documented supplier-cash scope; publication and live validation remain pending. See PAYMENT_PLANNER.md.

**2026-10-24 local planner refinement (DEC-146 / WF-141):** supplier columns and four weekly rows are now the default; Month summary exposes twelve month rows. Matrix amounts drill into existing payment details. Financial rules and local/live boundaries are unchanged; production publication remains pending.

Payment-planner local follow-up (DEC-149/WF-144): month checkboxes now update weekly/monthly outstanding tables immediately; the fixed three-month and Show month controls are superseded. Excel/PDF match the exact selected months. Locally verified; publication remains pending.


**Payment planner publication verified - 2026-10-24 (DEC-145 through DEC-150 / WF-140 through WF-145):** Live runtime `f0c1f91d7161804e69b35285cda8ce919a5cd339` is healthy. Payments > Payment planner includes weekly outstanding by default, optional Month summary, immediate selected-month checkboxes, USD/estimated INR, and Excel/PDF downloads with consistent dates and all PDF supplier columns together. The proposed Overview card is excluded; existing Overview code is unchanged. No demo records, dates or exchange rates were imported. Fresh full recovery ZIP, original/candidate isolated restores, 811 native tests, 7 analytics tests and exact-commit hosted CI passed. Live browser/download checks and 21 report comparisons passed. All 37 protected business tables remain exactly unchanged at workspace revision 1970; only sessions changed. This supersedes local-only and publication-pending status for the planner. Private backup and detailed verification receipts remain local.


### Fabrication weight-only local candidate — 2026-10-24
DEC-153 / WF-148: fabricated component details use final uploaded combined kg per machine without a required piece quantity. Current weights, purchased PPM, subassembly inventory counts and approval workflow are preserved. Publication is not implied by this candidate note.


### Segment-wise BOM screen — DEC-154 / WF-149
2026-10-24 candidate: read-only shared view at /implements/#/segments and /bom/#/segments; default SKU-finalised filter, all-catalogue controls, segment paging, technical images/codes and filtered CSV. Existing source BOMs, rates, staff approvals and inventory are unchanged. Publication requires the independent release verification gates.

### Forecast stock aging candidate — DEC-157 / WF-152
2026-11-01 local candidate at #/stock-aging adds forecast-only physical inventory values, requested long-duration age bands and proportional oldest-first division allocations. Separate immutable snapshots avoid replacing existing current-stock records. See LAE_STOCK_AGING.md. Live publication has not occurred.

2026-11-01 local redesign (DEC-159/WF-154): explicit overall/division scope, compact filters, per-unit stock/value/pending/unknown cards and a sticky-header aging table. Item summary remains above barcodes. This Stock Aging code remains unpublished; the separate authorized Current stock costing snapshot refresh does not publish this layout.

### Brand-first allocation correction - DEC-164 / WF-159
2026-11-02 local/test candidate. The shared stock-aging query supports explicit brand demand, exact-brand priority, confirmed residual equivalence, same-identity signed adjustments and controlled CCM10 companions. Physical stock values/age buckets are conserved; division values may move. New public drilldowns retain stock/forecast identities and separate assigned/price-reference RO provenance. The motor disclosure includes supplementary combined values without adding them again to physical totals. Source snapshots without allocationPolicy retain their previous behavior. No live publication is established by this baseline entry.

2026-11-02 release scope update: the user authorised publishing the completed DEC-164/165 allocation and aging changes with the reviewed policy snapshot. Preserve current physical costs, dates and quantities; exclude unfinished BC135 redistribution. Local test evidence is not a live publication claim.

### Current stock dashboard - DEC-166 / WF-161
2026-11-02 local candidate. Category overview, full item-code drilldown, five ordered costing cards and optional component/barcode disclosures now reuse unchanged stock costing calculations. Read-only category/item projections and matching exports are additive; default API batches and existing models remain supported. Live publication is not established by this entry.

2026-11-02 local display follow-up: category item rows now include sortable average landing INR/unit and revised INR/unit; both item code and name drill into the existing details. This follow-up is not yet published.

### Stock Aging category types - DEC-167 / WF-162
2026-11-03 local candidate: Power Weeder and Brush Cutter category drilldowns show forecast engine/type groups; Chaff Cutter shows blade-count groups. Group labels and age cells open filtered item/barcode detail. Missing classifications remain Not recorded. Brush Cutter forecast types are restored in a separately verified local snapshot; operational quantities, costs, dates and allocation decisions are unchanged. Not yet published.

2026-11-03 publication authorised: release DEC-167 / WF-162 category grouping and direct group-to-items navigation, with the verified Brush Cutter engine/type classification snapshot. Preserve all quantities, prices, dates, RO references and allocation decisions. Fresh recovery and isolated import checks precede deployment.

### Grade drilldown under engine - DEC-168 / WF-163
2026-11-03 local candidate: Power Weeder and Brush Cutter now have engine -> grade -> item/barcode navigation. Uses existing classifications; no data import or calculation changes. Chaff Cutter remains grouped by blade count.

2026-11-03 publication authorised for DEC-168 / WF-163: publish the engine-to-grade drilldown and grade-to-items navigation for Power Weeder and Brush Cutter. Read-only code release; retain all existing snapshots, stock, costs, dates and allocations.
