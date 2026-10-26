# IQRA HR Portal

## Online database setup

The application requires MongoDB and has no local database or offline mode.
Configure the server environment before starting it:

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to the MongoDB connection string and set
   `MONGODB_DB_NAME` to the database to use.
3. Set `INITIAL_ADMIN_PASSWORD` to a unique password of at least 12 characters.
   It is used only when the MongoDB database is empty and the initial admin
   account is created. Change it after first login if appropriate.
4. Install dependencies with `npm install`, then start the server with
   `npm run dev` or `npm run start`.

Keep `.env` private and do not commit MongoDB credentials. The existing local
JSON database is not imported; the MongoDB database starts with the standard
administrator account and asset lookup lists.
