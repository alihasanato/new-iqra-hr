# IQRA HR Portal — Technical Documentation

This document describes the current implementation and operation of IQRA HR
Portal. The application is a React single-page interface, an Express API, a
MongoDB persistence layer, and an optional Electron desktop shell. MongoDB is
the only application database; there is no offline or local-database mode.

## 1. Technology and runtime architecture

| Layer | Implementation |
| --- | --- |
| UI | React 19, TypeScript, Vite, Tailwind CSS 4, Lucide icons |
| API/server | Node.js, Express 4, TypeScript |
| Persistence | MongoDB via the MongoDB Node.js driver |
| Authentication | bcrypt password hashes, signed JWT bearer tokens |
| Sensitive field encryption | Node.js crypto, AES-256-GCM |
| Desktop | Electron, electron-updater, electron-builder (Windows NSIS) |
| Client-side exports | CSV and a small XLSX writer in `src/utils/xlsx.ts`; PDF printing through browser/Electron APIs |

### Request and startup flow

1. `server.ts` loads environment settings and connects to MongoDB before
   listening. A missing or unreachable database prevents startup.
2. The Express server mounts API routes under `/api`. In development, it mounts
   Vite middleware on the same server. In production, it serves the built
   frontend and its SPA fallback.
3. API requests pass through the database middleware. The database engine
   serializes requests and obtains a MongoDB-backed application-data lock. It
   checks a shared data-version marker and reloads the in-memory state only
   when another request has changed the data. Writes persist pending changes
   and advance the marker before returning the response. Direct MongoDB edits
   do not advance this marker, so restart the server after making them.
4. The React app calls same-origin `/api/...` endpoints through
   `AuthContext.authFetch`, which adds the current bearer token.
5. In a packaged desktop build, Electron loads the HTTPS application URL from
   `app-build/desktop-config.json`. The hosted server serves the frontend and
   API. The installer contains the Electron shell and this URL, not the
   frontend or Express server. Electron exposes window controls, PDF printing,
   app version, and update functions through a context-isolated preload bridge.

The regular server defaults to `HOST=0.0.0.0`. Electron does not run a local
server; it connects to the configured hosted service. Express uses HTTP, not
TLS termination, so a remote deployment must provide HTTPS at a trusted
reverse proxy or hosting layer.

## 2. Application capabilities

- Employee directory, employee records, search, filters, pagination, status
  updates, departure archiving, and printable ID cards.
- Employee profile fields for personal/contact data, job, section/department,
  project, work location, job duties, education, skills, attendance schedule,
  leave allowance, and attachments.
- Organization hierarchy for countries, cities, and offices; projects,
  sub-projects, and manager assignments.
- Attendance entry and vacation requests with approval/rejection, date overlap,
  and annual allowance checks.
- Salary records, payroll settings, monthly advances, and department payroll
  submissions with finance review.
- Employee custody assets, including categories, brands, serial numbers,
  warranty details, and assigned/returned/damaged/lost status.
- Audit event browsing and integrity verification.
- Employee CSV import/export and CSV template download. Employee reports can be
  exported as XLSX or PDF.
- Arabic and English UI, RTL layout, light/dark themes, and persistent
  non-sensitive UI preferences.
- Electron title-bar controls and stable GitHub-release updates.

## 3. Source tree

```text
server.ts                     Express entry point and Vite/static frontend
src/
  App.tsx                     Provider composition
  main.tsx                    React entry point
  app/                        Dashboard, navigation, and desktop shell
    components/
    hooks/
  assets/                     Asset custody feature
    components/
    hooks/
  attendance/                 Attendance feature (components/ and hooks/)
  audit/                      Audit feature (components/ and hooks/)
  auth/                       Login feature (components/ and hooks/)
  clearances/                 Clearance feature (components/ and hooks/)
  employees/                  Employee feature (components/ and hooks/)
  import-export/              Import/export feature (components/ and hooks/)
  organization/               Organization feature (components/ and hooks/)
  payroll/                    Payroll feature (components/ and hooks/)
  reports/                    Reports feature (components/ and hooks/)
  users/                      User administration (components/ and hooks/)
  vacations/                  Vacation feature (components/ and hooks/)
  verification/               QR verification (components/ and hooks/)
  shared/                     Reusable UI and hooks (components/ and hooks/)
  context/                    Authentication, language, and theme providers
  types/                      Frontend models and environment API settings
  utils/xlsx.ts               Browser-side XLSX workbook generation
server/
  db/database.ts              MongoDB connection, collections, seed, persistence
  middleware/auth.ts          JWT authentication and authorization helpers
  routes/                     Express route modules
  services/crypto.ts          Sensitive-field encryption and audit hashing
electron/
  main.cjs                    Desktop lifecycle, hosted app URL, updates, printing
  preload.cjs                 Context-isolated Electron API bridge
docs/
  TECHNICAL_DOCUMENTATION.md  This document
```

`dist/`, `app-build/`, and `release/` are build/package output locations, not
the source of truth for application code. `dist/` is the production frontend
build; `app-build/desktop-config.json` contains the desktop app's server URL;
`release/` contains the Electron installer and update metadata. Publishing a
desktop release updates only the Electron shell. Frontend and API changes must
be deployed separately to the server configured by `IQRA_SERVER_URL`.

## 4. Frontend organization

`src/App.tsx` composes the authentication, theme, and language providers.
Dashboard orchestration and primary-screen selection live under `src/app/`;
navigation is implemented with application state rather than a URL router.
Each feature keeps its UI in `components/` and state, event handling, and
operations in `hooks/`. Feature components compose UI and call hooks, while
cross-feature reusable components and hooks live under `src/shared/`.

Major screens are:

| Screen/component | Responsibility |
| --- | --- |
| `EmployeeTable` | Employee directory, filters, create/edit entry points, CSV actions |
| `EmployeeFormPage`, `EmployeeDetailPage` | Employee create/edit and record details |
| `EmployeeCustodyPage`, `CustodyAssetView` | Employee-specific and general asset custody |
| `AttendanceView`, `VacationView` | Attendance entries and vacation lifecycle |
| `SalaryView`, `DepartmentPayrollView` | Finance records and department payroll workflow |
| `OrganizationPage`, `UsersPage` | Organization structure and user administration |
| `ReportsPage`, `AuditLogView` | Reports, audit events, and integrity checks |
| `EmployeeIdCardPage`, `QrVerificationPage` | Printable cards and QR verification |
| `ImportExportPage` | Employee CSV import and template download |

`AuthContext` stores the session token in `sessionStorage` and exposes
`authFetch` and permission helpers. Theme, language, and selected table
preferences are stored in browser `localStorage`; employee records are not
stored there.

## 5. Server API

API responses are JSON except for CSV downloads. Most routes require
`Authorization: Bearer <token>`; public exceptions include login, health, and
QR verification. Authorization is enforced on the server and should not rely
only on UI visibility.

| Route prefix | Main endpoints and purpose |
| --- | --- |
| `/api/health` | `GET` service status |
| `/api/auth` | `POST /login`, `GET /me`; user administration at `GET/POST /users` and `PATCH /users/:id`. Creating an account requires an `employeeId`; updates can attach an employee to legacy accounts. |
| `/api/employees` | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/departure`, `GET /reports`, `GET /:id/qr`, `POST /verify-qr` |
| `/api/assets` | Asset list/detail/create/update/delete; category and brand metadata under `/meta/categories` and `/meta/brands` |
| `/api/attendance` | `GET /`, `POST /` |
| `/api/vacations` | `GET /`, `POST /`, `PUT /limits/:employeeId`, `PATCH /:id/status` |
| `/api/salaries` | Salary list/create, payroll settings (`GET/PUT /settings`), advances (`GET/POST /advances`) |
| `/api/department-payroll` | List and create/update submissions; `PATCH /:id/review` for finance review |
| `/api/organization` | `GET /`, `PUT /structure`, `PUT /projects` |
| `/api/audit-logs` | Audit list and `GET /verify` integrity verification |
| `/api/import-export` | `GET /export-csv`, `GET /template-csv`, `POST /import-csv` |

The exact validation rules and response fields are defined by each route in
`server/routes/`. Requests with invalid input return a non-success status and a
JSON `error` message.

## 6. Persistence and data model

`server/db/database.ts` defines the server-side records and maps them to MongoDB
collections. Record IDs are used as MongoDB `_id` values.

| Collection/document | Purpose |
| --- | --- |
| `users` | User profiles, optional employee link, role, permissions, password hash, and active state |
| `employees` | Current employee records |
| `departedEmployees` | Archived employee records with departure date |
| `assets` | Custody assets assigned to employees |
| `attendance` | Attendance records |
| `vacationRequests` | Vacation requests and review state |
| `salaries` | Salary and compensation records |
| `advanceRecords` | Salary advances |
| `departmentPayrollSubmissions` | Department payroll rows and submission/review state |
| `projects` | Projects and nested sub-projects |
| `categories`, `brands` | Asset lookup values |
| `auditLogs` | Audit events and integrity hashes |
| `settings` | Payroll settings (`_id: "payroll"`) and organization countries/offices (`_id: "organization"`) |
| `locks` | MongoDB-backed lock used to coordinate application-data requests |

The organization structure stores countries, cities, and offices in a settings
document. Project hierarchy is stored separately in `projects`. Employee
records can reference country/city/office and project/sub-project IDs while
also retaining display names.

System users can be linked to employee records by `employeeId`. New user
accounts require a valid employee ID; existing accounts without the link remain
editable so an administrator can associate them. Organization project,
sub-project, and city manager assignments use employee IDs, not user-account
IDs. For existing project assignments, the organization API maps a linked
system user's old manager reference to the associated employee; unresolved
legacy references must be reassigned to an employee before the project list is
saved.

On a completely empty database, the server creates an initial `super_admin`
and default asset categories/brands. It does not migrate or import a legacy
local JSON database. Back up MongoDB before upgrades or administrative data
changes. Employee CSV export is not a full database backup.

## 7. Authentication and permissions

Passwords are hashed with bcrypt. Successful login returns a signed JWT that
expires after eight hours. The browser sends the JWT as a bearer token; the
server reloads the user and verifies the account is active for each protected
request.

| Role | Main capabilities |
| --- | --- |
| `super_admin` | Full application permissions, including users, employees, payroll, assets, attendance, and audit |
| `hr_manager` | Employee management, attendance, assets, cards, and audit |
| `department_manager` | Employee read access and payroll submission for the manager's assigned department |
| `payroll_officer` | Sensitive salary access, payroll writes, employee read access, and attendance management |
| `auditor` | Employee read access and audit review |

The permission strings are assigned in `server/routes/auth.routes.ts`; route
middleware and role checks determine the actual access for each operation.
Sensitive salary and personal fields are masked for users without the required
permissions.

## 8. Security and sensitive data

- `personalEmail`, `idNumber`, and `baseSalary` are encrypted before storage
  using AES-256-GCM. The encryption key is derived from `ENCRYPTION_KEY` with
  scrypt. The server also uses the derived key for audit-log HMACs.
- User passwords are stored as bcrypt hashes. Authentication uses signed JWTs.
- Sensitive employee values are returned decrypted only to authorized callers;
  other responses mask the values.
- CSV exports include sensitive employee fields only when the caller has the
  appropriate salary/sensitive-data permission.
- Electron disables Node integration, enables context isolation and sandboxing,
  and exposes a limited API through `preload.cjs`.
- Express adds security-related response headers. This does not replace HTTPS
  or appropriate network controls for remote deployments.

### Key management warning

The current implementation has built-in fallback values for `JWT_SECRET` and
`ENCRYPTION_KEY`; these are not suitable production secrets. Set unique secrets
before production use. **The encryption key must remain the same for all data
encrypted with it.** Changing `ENCRYPTION_KEY` without first decrypting and
re-encrypting existing fields makes those values unreadable. In particular,
do not add a new encryption key to a database that has already stored values
using the built-in fallback unless a key migration is being performed.

## 9. Environment configuration

Copy `.env.example` to `.env` for direct server development or when configuring
the hosted application server. Never commit `.env` or share its contents.
Packaged Electron clients do not connect to MongoDB directly and do not read a
per-user `.env`; they connect to the hosted application server over HTTPS.

| Variable | Required/behavior |
| --- | --- |
| `MONGODB_URI` | Required. MongoDB connection URI. |
| `MONGODB_DB_NAME` | Database name. The example uses `iqra_hr`; if omitted, the server fallback is `iqra-hr`. Set explicitly to avoid ambiguity. |
| `INITIAL_ADMIN_PASSWORD` | Required only when the server initializes a completely empty database; at least 12 characters. |
| `JWT_SECRET` | Signing secret for sessions. Set a unique secret in production. Changing it invalidates existing sessions. |
| `ENCRYPTION_KEY` | Key material for sensitive-field encryption and audit HMACs. Set before storing production data and preserve it. |
| `PORT` | HTTP port; defaults to `3000`. |
| `HOST` | Bind address; defaults to `0.0.0.0` in direct server mode. Use `127.0.0.1` for machine-local development. |
| `NODE_ENV` | Runtime environment. `npm run start` also explicitly selects production behavior. |
| `VITE_DEV_SERVER_URL` | Optional Electron development URL; defaults to `http://localhost:3000`. |
| `IQRA_APP_PATH`, `IQRA_WEB_PATH` | Optional app and frontend paths for production server deployments. |
| `IQRA_SERVER_URL` | Build-time setting for the Windows desktop installer. Required; HTTPS origin serving the IQRA HR web app and API. Can be set in `.env` or the build environment. Only the URL is included in the installer, never database credentials. |

For Atlas SRV errors such as `querySrv` or `EBADRESP`, first verify that the
hostname in `MONGODB_URI` matches the Atlas connection string and that DNS
resolution works from the target computer. If needed, use another network/DNS
resolver or the standard `mongodb://` URI.

## 10. Development, builds, and checks

```powershell
npm install
Copy-Item .env.example .env
# Configure .env, then:
npm run dev
```

Useful scripts:

| Script | Description |
| --- | --- |
| `npm run dev` | Express API plus Vite development middleware at the configured port |
| `npm run build` | Vite production frontend build in `dist/` |
| `npm run start` | Production-mode Express server; expects a built frontend |
| `npm run preview` | Vite frontend preview only; not a replacement for the API server |
| `npm run lint` | TypeScript check using `tsc --noEmit` |
| `npm run electron:dev` | Launch Electron against the dev URL; start `npm run dev` separately |
| `npm run electron:prepare` | Generate `app-build/desktop-config.json` from `IQRA_SERVER_URL` |
| `npm run electron:build` | Build a Windows NSIS installer without publishing |
| `npm run electron:publish` | Build and upload installer/update metadata to GitHub Releases |

There is no dedicated test script in `package.json`.

## 11. Windows packaging and release process

`electron-builder` packages the desktop client and its generated
`app-build/desktop-config.json` into a Windows NSIS installer under `release/`.
Set `IQRA_SERVER_URL` to the organization's public HTTPS application URL before
building or publishing. Packaged startup opens that URL directly, so users see
the login screen without configuring MongoDB. The deployed Node.js server reads
MongoDB configuration from its own protected environment. Keep the server and
desktop client on a trusted HTTPS origin; the installer must not contain MongoDB
credentials.

For a release:

1. Increment `version` in `package.json` and commit the change.
2. Create and push a matching `v<version>` tag.
3. Provide a `GH_TOKEN` with permission to publish releases to
   `alihasanato/new-iqra-hr`.
4. Set `IQRA_SERVER_URL` to the production HTTPS application URL.
5. Run `npm run electron:publish` on Windows and confirm the installer and
   updater metadata appear in the GitHub Release.

The updater is configured for stable releases and does not auto-download:
users can check, download, and install through the title bar. The first release
with the updater was 0.6.0; older installed versions need a manual installer
upgrade once. Application updates use the same hosted service URL configured
for that release.

## 12. Operational guidance

- Use MongoDB backups/snapshots and periodically test restore procedures.
- Keep secrets outside source control and build artifacts. Do not put database
  credentials or `GH_TOKEN` in frontend code or packaged files.
- For a multi-user web deployment, use HTTPS, restrict inbound access, and
  provide only the database network access the server needs.
- Keep release changes compatible with existing MongoDB documents and preserve
  the data-encryption key. Schema evolution should account for existing records
  because the project does not use a separate migration framework.
- Verify the first administrator can log in, then create named user accounts
  with only the required roles/permissions.
