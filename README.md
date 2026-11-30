# IQRA HR Portal

## Online database setup

The application requires MongoDB and has no local database or offline mode.
Configure the server environment before starting it:

### Packaged Windows app

The MongoDB connection string is intentionally not bundled into the executable.
On first launch, the app creates a configuration template and displays its exact path
(inside Electron's per-user application data folder):

`<Electron userData folder>\\.env`

Edit that file with a text editor, set `MONGODB_URI` and `MONGODB_DB_NAME`, then
restart the app. Each computer needs this configuration and network access to
the MongoDB server.

If startup reports `querySrv` or `EBADRESP`, the app has read the connection
string, but that computer could not resolve the MongoDB Atlas SRV DNS record.
Check the hostname against the connection string in Atlas. If it is correct,
try another network or DNS resolver, or use Atlas's standard `mongodb://`
connection string instead of its `mongodb+srv://` connection string. This
failure happens before MongoDB checks the username and password.

### Running the server directly

Copy `.env.example` to `.env` in the project directory, set `MONGODB_URI` using
the LEGACY connection string and `MONGODB_DB_NAME`,
then start the server with `npm run dev` or `npm run start`.

### Initial database setup

Set `INITIAL_ADMIN_PASSWORD` to a unique password of at least 12 characters
when the MongoDB database is empty. It is used only when the initial admin
account is created; it is not needed for an already-initialized database.

Keep `.env` private and do not commit MongoDB credentials. The existing local
JSON database is not imported; the MongoDB database starts with the standard
administrator account and asset lookup lists.

## Desktop app updates

The Electron app checks the public GitHub Releases page for updates on startup.
Users can also select **Check for updates** in the title bar, download an
available version, and restart to install it. The update replaces application
files only; the MongoDB configuration in Electron's user-data folder is kept.

The first release containing the updater is version 0.6.0. Users on older
versions must install its setup file once; subsequent stable releases install
through the app.

To publish a release, update the version in `package.json`, create and push a
matching `v<version>` tag, and run `npm run electron:publish` with a GitHub
`GH_TOKEN` available in the publishing environment. The command uploads the
Windows installer and update metadata to the configured public GitHub
repository. Never put the token in source code or the installed app. Keep
releases backward-compatible with the existing MongoDB data and deployment.
