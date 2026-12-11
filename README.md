# Tntra Pulse

Tntra Pulse is the Tntra Survey platform for employee surveys and employee Net Promoter Score (eNPS). All three developers will deliver Module 01 (Authentication and User Management) together before moving on to surveys. The plan below assigns each developer a feature from PostgreSQL through Express to React. Use synthetic data for local development.

## Prerequisites

- Git and access to the shared GitHub repository.
- Node.js 22.12+ with npm. The scaffold was verified with Node.js 26.
- pgAdmin 4 and a running local PostgreSQL server. pgAdmin is the client used to create and manage the development database.
- Available local ports for Express (3000), Vite (5173), and PostgreSQL (5432 by default).

## Set up your checkout

Clone the shared repository and install the locked dependencies. If you already have a checkout, run the install from its root.

```sh
git clone https://github.com/YashTntra/Tntra_Survey_Platform.git
cd Tntra_Survey_Platform
npm ci
```

### Configure PostgreSQL in pgAdmin

1. Open pgAdmin and connect to your local PostgreSQL server. If it is missing under **Servers**, right-click **Servers → Register → Server**. Give it a name and enter `127.0.0.1` as the host, `5432` as the port (or your server's actual port), `postgres` as the maintenance database, and your local PostgreSQL admin username and password.
2. Under the server, right-click **Login/Group Roles → Create → Login/Group Role**. Set **Name** to `tntra_pulse`, enter a local password on the **Definition** tab, and enable **Can login?** on **Privileges**. Save. If the role already exists, reuse it with its local password.
3. Right-click **Databases → Create → Database**. Set **Database** to `tntra_pulse` and **Owner** to `tntra_pulse`, then save. If the database already exists, verify that the role can connect and has permission to create tables for development.
4. If `server/.env` is missing, copy `server/.env.example` to `server/.env`. Set the connection URL to match the PostgreSQL role and database you configured. Use the password for that role. Percent-encode reserved characters in the password, for example `@` as `%40`. Git ignores `server/.env`.

```dotenv
PORT=3000
DATABASE_URL=postgresql://tntra_pulse:YOUR_LOCAL_PASSWORD@127.0.0.1:5432/tntra_pulse
```

The readiness endpoint checks connectivity with `SELECT 1`. Feature migrations are planned in the order documented below.

### Start and verify the app

From the repository root, start each command in its own terminal.

```sh
npm run dev -w server
npm run dev -w client
```

Open the URL Vite prints, usually `http://localhost:5173/`. Verify API liveness, database readiness, and the Vite proxy. Use the printed Vite port if it differs from 5173. If you change the Express port, update the proxy target in `client/vite.config.js`.

```sh
curl http://localhost:3000/api/health
curl http://localhost:3000/api/ready
curl http://localhost:5173/api/ready
npm test
npm run build
```

Expect HTTP 200 and `{"status":"ok"}` from health, and HTTP 200 and `{"status":"ready"}` from both readiness requests. If readiness returns 503, check that PostgreSQL is running and that the password, database name, and server port in `server/.env` match your instance. The tests and production build should exit successfully.

For each developer's setup confirmation, record the developer name or role, the tested commit SHA, and the results of the clean install, API checks, tests, and build.

## Common setup checklist

- [x] React/Vite and Express npm workspace scaffold
- [x] Vite proxy, API liveness, and PostgreSQL readiness endpoints
- [x] Environment template, Git exclusions, and local Git repository
- [x] Module ownership, migration order, and proposed API contract documented
- [x] Clean dependency install, frontend build, and backend smoke test verified on the original workstation
- [x] API readiness verified through the Vite proxy with a live PostgreSQL connection during initial setup
- [ ] Verify readiness against the local PostgreSQL database configured through pgAdmin
- [ ] Collect setup confirmations from all three developers using the shared checkout
- [ ] Confirm the proposed survey and results-publication rules with the team

## Module 01 — Authentication and user management

The folders named below are relative to the repository root. The current scaffold starts Express in `server/src/server.js`, configures the application in `server/src/app.js`, and starts React in `client/src/main.jsx`. The feature files and SQL scripts below are planned additions. Each Express feature has a route file with request handling and parameterized SQL. Features share the PostgreSQL connection, middleware, and reusable password and email functions.

### Who builds what

Paths in the server and client columns are relative to `server/src/` and `client/src/`. Each developer owns the API, its tests, and the corresponding screens.

| Developer and proposed branch | Server responsibilities | Client responsibilities |
| --- | --- | --- |
| **1 · Authentication and security** · `feature/module-01-authentication` | Own `routes/auth.routes.js`, `config/session.js`, and authentication, role, and first-login middleware. Implement login, logout, current user, PostgreSQL-backed sessions, active-account checks, session revocation, login rate limiting, and CSRF protection. Test in `server/test/auth.test.js`. | Own `pages/Login.jsx`, `context/AuthContext.jsx`, `components/ProtectedRoute.jsx`, `components/Navbar.jsx`, and `api/auth.api.js`. Route first-login users to password setup. |
| **2 · User management** · `feature/module-01-user-management` | Own `routes/users.routes.js`. Build Admin-only create, list, retrieve, edit, and activate/deactivate operations. Normalize email, reject duplicates, and allow Admins to assign HR or Employee roles. Coordinate invitations with Developer 3 and session revocation with Developer 1. Test in `server/test/users.test.js`. | Own `pages/UserManagement.jsx`, `pages/UserForm.jsx`, and `api/users.api.js`. Build the searchable user list, account form, and role and status controls. |
| **3 · Passwords and invitations** · `feature/module-01-password-invitations` | Own `routes/password.routes.js`, `utils/password.js`, and `utils/email.js`. Generate expiring temporary passwords, hash and verify passwords with bcrypt, deliver invitations, handle resends and delivery failures, and implement first-login change, self-service change, and Admin reset. Test in `server/test/password.test.js`. | Own `pages/FirstLogin.jsx`, `pages/Profile.jsx`, and `api/password.api.js`. Validate new-password confirmation and integrate the password and invitation actions with the other developers’ screens. |

### Database migrations and seeds

| Run order | Planned SQL file | Owner | Purpose |
| --- | --- | --- | --- |
| 1 | `database/migrations/001_create_users.sql` | **Developer 2**, reviewed by all three | Define the user ID, name, unique normalized email, password hash, role, active flag, first-login flag, temporary-password expiry, invitation status, and timestamps. Use role values `ADMIN`, `HR`, and `EMPLOYEE` consistently across SQL, API, and client. |
| 2 | `database/migrations/002_create_sessions.sql` | **Developer 1** | Create the session table expected by the PostgreSQL session store used with Express. |
| After migrations, for local development | `database/seeds/001_seed_users.sql` | **Developer 2** | Supply fictional accounts for testing login, permissions, and password flows on each developer’s local database. |

Developer 3 uses the credential and invitation fields in the users table. Coordinate schema changes with Developer 2 so the team has one users migration. Each developer applies the same scripts in order to their own local PostgreSQL database through pgAdmin.

#### Shared `users` fields

Use these PostgreSQL column names in migrations and queries.

| Column | PostgreSQL type | Rule |
| --- | --- | --- |
| `id` | `INTEGER` | Generated identity and primary key. |
| `name` | `VARCHAR(150)` | Required display name. |
| `email` | `VARCHAR(255)` | Required and unique. Trim and lowercase before storage or lookup. |
| `password_hash` | `TEXT` | Required bcrypt hash of the current temporary or permanent password. Server-only. |
| `role` | `VARCHAR(20)` | Required. Allowed values are `ADMIN`, `HR`, and `EMPLOYEE`. |
| `is_active` | `BOOLEAN` | Required. Defaults to `TRUE`. |
| `must_change_password` | `BOOLEAN` | Required. Defaults to `TRUE` for invited users. Set to `TRUE` on temporary-password reset. |
| `temporary_password_expires_at` | `TIMESTAMPTZ` | Expiry of the current temporary password. Clear to `NULL` after setting a permanent password. |
| `invitation_status` | `VARCHAR(20)` | Required. Defaults to `PENDING`. Record `SENT` when the email provider accepts the invitation or `FAILED` when sending fails. |
| `created_at` | `TIMESTAMPTZ` | Defaults to `NOW()` on insert. |
| `updated_at` | `TIMESTAMPTZ` | Defaults to `NOW()` on insert. Refresh on account updates. |

### API contract

| Owner | Access | Planned endpoints |
| --- | --- | --- |
| Developer 1 | Login with credentials, then use the current session | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Developer 2 | Admin | `POST /api/users`, `GET /api/users`, `GET /api/users/:id`, `PATCH /api/users/:id`, `PATCH /api/users/:id/status` |
| Developer 3 | Restricted first-login session | `POST /api/auth/first-password` |
| Developer 3 | Authenticated user | `PATCH /api/auth/password` |
| Developer 3 | Admin | `POST /api/users/:id/reset-password`, `POST /api/users/:id/resend-invite` |

#### Login and first-password setup

For a successful `POST /api/auth/login`, Express establishes the session and returns HTTP `200 OK`. The JSON field `user.mustChangePassword` is the boolean value of `users.must_change_password`. Example for an invited employee signing in with a valid temporary password:

```json
{
  "user": {
    "id": 42,
    "name": "Alex Shah",
    "email": "alex.shah@example.com",
    "role": "EMPLOYEE",
    "mustChangePassword": true
  }
}
```

- **True.** React opens the first-password screen. The server allows session lookup, logout, and `POST /api/auth/first-password`. Other protected feature endpoints return HTTP `403` with `error.code` set to `PASSWORD_CHANGE_REQUIRED`.
- **False.** React opens the role’s home screen. After a successful first-password change, the server clears the flag and expiry, and the client refreshes the user through `GET /api/auth/me`. This endpoint uses the same `user` object shape on page reload.
- **Expired temporary password.** Login returns HTTP `403` with `error.code` set to `TEMPORARY_PASSWORD_EXPIRED`. First-password setup requires a valid restricted session.

#### Account created but invitation email failed

For `POST /api/users`, save the account with `invitation_status = 'PENDING'` before attempting email delivery. If the account was created and sending fails, keep its ID, persist `invitation_status = 'FAILED'`, and return HTTP `201 Created` with this response shape:

```json
{
  "user": {
    "id": 42,
    "name": "Alex Shah",
    "email": "alex.shah@example.com",
    "role": "EMPLOYEE",
    "invitationStatus": "FAILED"
  },
  "warning": {
    "code": "INVITATION_EMAIL_FAILED",
    "message": "Account created. The invitation email could not be sent."
  }
}
```

The Admin screen shows the saved user and the warning. Its **Resend invitation** action calls `POST /api/users/42/resend-invite` for this example. Repeating account creation with the same email returns HTTP `409`. The temporary password and its hash stay out of API responses.

### Shared files and handoffs

- **Developer 1** owns Express startup and route registration in `server/src/server.js` and `server/src/app.js`, shared error handling in `server/src/middleware/error.middleware.js`, and the client request helper in `client/src/api/api.js`. Developers 2 and 3 use Developer 1’s authentication, role, first-login, and session-revocation functions.
- **Developer 2** owns the shared PostgreSQL connection in the planned `server/src/config/db.js` and the React page routing in the planned `client/src/App.jsx`. Keep `DATABASE_URL` as the connection setting used by the existing scaffold.
- **Developer 3** owns `server/.env.example` and this README. Document session and email settings here as they are agreed. The company email provider is pending confirmation. Developer 3 supplies password verification to Developer 1 and temporary-password generation, hashing, and invitation delivery to Developer 2.
- **All three** use the field names and response examples above for client integration and API tests. Use seeded users and test-only substitutes for unfinished dependencies during parallel work.

## Later modules — proposed survey and results-publication rules

- **Access.** Admins manage invited accounts and access. HR builds and publishes surveys, closes or reopens them, reviews anonymous responses, and publishes aggregate results. Employees submit to eligible surveys and can view published aggregates.
- **Participation and anonymity.** Each employee can submit once per survey. Enforce uniqueness on `(user_id, survey_id)` in `participation`. Store participation, the response, and its answers in a single transaction. Response records carry no user ID, and HR response views omit account identities.
- **eNPS.** Promoters score 9–10, passives score 7–8, and detractors score 0–6. Calculate eNPS as `100 × (promoters − detractors) / valid scores`. The denominator includes valid passive scores.
- **Results publication.** The proposed threshold is five valid eNPS scores per survey. Employees see published aggregate results. Survey publication and results publication are separate operations.

Record who confirmed these rules and any changes the team agreed to before marking the checklist item complete.

### Proposed survey endpoints

| Role | Endpoints | Developer |
| --- | --- | --- |
| HR | `POST /api/surveys`, `PATCH /api/surveys/:id`, `PUT /api/surveys/:id/questions` | 2 |
| HR | `POST /api/surveys/:id/publish`, `POST /api/surveys/:id/close`, `POST /api/surveys/:id/reopen` | 2 |
| Employee, HR | `GET /api/surveys`, `GET /api/surveys/:id`, scoped by role | 2 |
| Employee | `POST /api/surveys/:id/submissions` | 3 |
| HR | `GET /api/surveys/:id/responses`, `GET /api/surveys/:id/analytics` | 3 |
| HR | `POST /api/surveys/:id/results/publish` | 3 |
| Employee | `GET /api/surveys/:id/results`, `GET /api/results/trends` | 3 |

Use JSON errors shaped as `{"error":{"code":"...","message":"..."}}`. Use 400 for invalid input, 401 for missing or invalid authentication, 403 for insufficient role, 404 for a missing resource or one hidden from the caller, and 409 for duplicate submissions or incompatible lifecycle changes.
