# IQRA HR Portal

IQRA HR Portal is a bilingual Arabic/English human-resources and workforce
administration application. It gives authorized staff one place to manage
employee records, attendance, leave, payroll workflows, organizational
structure, and assigned assets. It is available as a web application served by
the Node.js server and as a Windows desktop application built with Electron.

The application is backed by MongoDB. It has no local database or offline mode:
the server must be able to connect to MongoDB at startup and for normal
operation.

A summary of the new updates for users is available at: [Changelog](CHANGELOG.md).

## What the application includes

- **Employee directory and records:** create, search, filter, update, and
  archive employee profiles; manage employment details, documents, work
  locations, and job duties.
- **Organization management:** maintain countries, cities, and offices, plus
  projects, nested sub-projects, and manager assignments.
- **Attendance and leave:** record attendance and administer vacation requests
  with annual allowances, overlap checks, and approval status.
- **Payroll:** review salary records, record advances within configured limits,
  and prepare, submit, approve, or reject department payroll.
- **Assets and custody:** assign equipment to employees and track categories,
  brands, serial numbers, warranty, and return/damage/loss status.
- **Reporting and audit:** view employee reports, review audit events, and
  verify audit-log integrity.
- **Import, export, and identity:** import/export employee CSV data, download a
  CSV template, create printable employee ID cards, and verify card QR codes.
- **Access and usability:** permission-based roles, Arabic/English localization
  with right-to-left layout, light/dark themes, and paginated searchable views.
- **Windows desktop:** frameless Electron window, PDF printing, and in-app
  stable-release updates.

For system architecture, data structures, API routes, permissions, and
operational details, see [Technical Documentation](docs/TECHNICAL_DOCUMENTATION.md).

## Requirements

- Node.js and npm versions compatible with the dependencies in `package.json`.
- A reachable MongoDB deployment and a database user with permission to read
  and write the configured database.
- Windows is required to produce the configured NSIS installer.

## Run locally

From the repository root, install dependencies and create a local environment
file:

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env` and set at least `MONGODB_URI` and `MONGODB_DB_NAME`. See
[Environment configuration](docs/TECHNICAL_DOCUMENTATION.md#environment-configuration)
for all supported settings. Do not commit `.env`.

Start the application:

```powershell
npm run dev
```

Open `http://localhost:3000`. The development server starts Express and mounts
Vite's development middleware on the same port. MongoDB must be reachable before
the server can start.

For a production-mode web build:

```powershell
npm run build
npm run start
```

`npm run start` serves the built frontend and API from the Node.js server. It
still requires the MongoDB configuration in `.env`.

## First database initialization

When connecting to a completely empty MongoDB database, set
`INITIAL_ADMIN_PASSWORD` in `.env` to a unique password of at least 12
characters before the first start. The initial administrator username is
`admin`; the configured password is hashed before it is stored. The password
is used only to create the initial account and is not required on later starts.

The first initialization also creates the default asset categories and brands.
The application does not import data from an old local JSON database. Existing
MongoDB databases are not reseeded.

## Windows desktop build and updates

Start the web/API development server with `npm run dev`, then in a second
terminal run:

```powershell
npm run electron:dev
```

To build a Windows installer without publishing it:

```powershell
$env:IQRA_SERVER_URL = "https://hr.example.org"
npm run electron:build
```

Replace the example with the public HTTPS address of the deployed IQRA HR
application server. The installer stores only this service URL and opens the
login screen directly; users are not asked for MongoDB details. MongoDB
credentials and encryption keys stay configured on the server and are never
included in the installer. The hosted server must serve both the application
and its `/api` endpoints from the same origin. Build output is written to
`release/`.

The desktop app checks the public GitHub Releases page for stable updates on
startup. Users can also choose **Check for updates** in the title bar. The
desktop installer updates the Electron shell only. The application UI and API
are loaded from the server at `IQRA_SERVER_URL`, so deploy web/API changes to
that server separately; publishing a GitHub desktop release does not deploy
them. Web-only changes do not require a new desktop installer. MongoDB
configuration remains on the hosted server. Versions older than 0.6.0 require
one manual installer update before in-app updates are available.

To publish a desktop release:

1. Update `version` in `package.json`.
2. Commit the version change and create and push the matching `v<version>` tag.
3. Run `npm run electron:publish` with a GitHub `GH_TOKEN` that can publish
   releases to the repository configured in `package.json`.

The command builds the Windows Electron installer and uploads it and the
updater metadata; it does not build or deploy the hosted web application. Deploy
web/API changes to the production server separately. Keep the token in the
publishing environment, never in source code or the installed app. Set
`IQRA_SERVER_URL` to the production HTTPS address before publishing. Preserve
compatibility with existing MongoDB records and encryption keys between releases.

## Project scripts

| Command                    | Purpose                                                        |
| -------------------------- | -------------------------------------------------------------- |
| `npm run dev`              | Start Express with Vite development middleware.                |
| `npm run build`            | Build the frontend into `dist/`.                               |
| `npm run start`            | Start Express in production mode and serve the frontend build. |
| `npm run preview`          | Preview the Vite frontend build.                               |
| `npm run lint`             | Run TypeScript with `tsc --noEmit`.                            |
| `npm run electron:dev`     | Launch Electron against the local development server.          |
| `npm run electron:prepare` | Generate desktop configuration from `IQRA_SERVER_URL`.       |
| `npm run electron:build`   | Build the Windows installer without publishing.                |
| `npm run electron:publish` | Build and publish the Windows installer and update metadata.   |

## Operational and security notes

- Keep MongoDB credentials and all secret keys private. Back up MongoDB using
  your database provider's backup procedures; CSV export is not a full database
  backup.
- Sensitive employee fields are encrypted at rest. Configure and preserve the
  same `ENCRYPTION_KEY` used for existing records; changing it without a
  re-encryption migration makes previously encrypted values unreadable.
- Set a unique `JWT_SECRET` and `ENCRYPTION_KEY` before production use. Review
  the key-handling caveats in the technical documentation before changing keys
  on a database that already contains records.
- Express serves HTTP; it does not terminate TLS. For a shared or remote web
  deployment, put it behind a correctly configured HTTPS reverse proxy and
  restrict database/network access appropriately.
- The server run directly from the project defaults to `0.0.0.0`; set
  `HOST=127.0.0.1` for a machine-local browser setup. The desktop app connects
  to the configured hosted server and does not run a local server.

### MongoDB Atlas DNS troubleshooting

If startup reports `querySrv` or `EBADRESP`, the application loaded the
connection string but could not resolve the MongoDB Atlas SRV DNS record.
Check the hostname against the connection string in Atlas. If it is correct,
try another network or DNS resolver, or use Atlas's standard `mongodb://`
connection string instead of its `mongodb+srv://` connection string. This
failure occurs before MongoDB checks the username and password.
