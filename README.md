# Tntra Pulse

Tntra Pulse is the Tntra Survey platform for employee surveys and employee Net Promoter Score (eNPS). This guide covers developer onboarding, the common setup checklist, and the survey rules for team confirmation. Use synthetic data for local development.

## Prerequisites

- Git and access to the shared GitHub repository.
- Node.js 22.12+ with npm. The scaffold was verified with Node.js 26.
- pgAdmin 4 and a running local PostgreSQL server. pgAdmin is the client used to create and manage the development database.
- Available local ports for Express (3000), Vite (5173), and PostgreSQL (5432 by default).

## Set up your checkout

Once the first push is complete, clone the shared repository and install the locked dependencies. If you already have a checkout, run the install from its root.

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
- [ ] Publish to the shared GitHub repository and collect setup confirmations from all three developers
- [ ] Confirm the proposed survey and results-publication rules with the team

## Module ownership

| Developer | Owns | Feature branch |
| --- | --- | --- |
| 1 | Invited accounts, authentication, and role checks | `feature/identity` |
| 2 | Survey questions and draft, publish, close, and reopen operations | `feature/survey-engine` |
| 3 | Submissions, HR response review, and aggregate analytics | `feature/responses-analytics` |

Use routes → controllers → services → repositories for backend modules. Mount endpoints under `/api` and use the roles `admin`, `hr`, and `employee`. Developer 1 supplies authentication and role middleware. Developer 2 supplies survey state and question validation. Developer 3 uses those contracts to validate submissions and compute eNPS. Coordinate shared test fixtures and route contracts before implementing modules. Run the tests and build before opening a PR, and coordinate a demo and peer review before merging.

## Proposed survey and results-publication rules

- **Access.** Admins manage invited accounts and access. HR builds and publishes surveys, closes or reopens them, reviews anonymous responses, and publishes aggregate results. Employees submit to eligible surveys and can view published aggregates.
- **Participation and anonymity.** Each employee can submit once per survey. Enforce uniqueness on `(user_id, survey_id)` in `participation`. Store participation, the response, and its answers in a single transaction. Response records carry no user ID, and HR response views omit account identities.
- **eNPS.** Promoters score 9–10, passives score 7–8, and detractors score 0–6. Calculate eNPS as `100 × (promoters − detractors) / valid scores`. The denominator includes valid passive scores.
- **Results publication.** The proposed threshold is five valid eNPS scores per survey. Employees see published aggregate results. Survey publication and results publication are separate operations.

Record who confirmed these rules and any changes the team agreed to before marking the checklist item complete.

## Proposed API contract

| Role | Endpoints | Developer |
| --- | --- | --- |
| Invited user | `POST /api/auth/login` | 1 |
| Admin | `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id` | 1 |
| HR | `POST /api/surveys`, `PATCH /api/surveys/:id`, `PUT /api/surveys/:id/questions` | 2 |
| HR | `POST /api/surveys/:id/publish`, `POST /api/surveys/:id/close`, `POST /api/surveys/:id/reopen` | 2 |
| Employee, HR | `GET /api/surveys`, `GET /api/surveys/:id`, scoped by role | 2 |
| Employee | `POST /api/surveys/:id/submissions` | 3 |
| HR | `GET /api/surveys/:id/responses`, `GET /api/surveys/:id/analytics` | 3 |
| HR | `POST /api/surveys/:id/results/publish` | 3 |
| Employee | `GET /api/surveys/:id/results`, `GET /api/results/trends` | 3 |

Use JSON errors shaped as `{"error":{"code":"...","message":"..."}}`. Use 400 for invalid input, 401 for missing or invalid authentication, 403 for insufficient role, 404 for a missing resource or one hidden from the caller, and 409 for duplicate submissions or incompatible lifecycle changes.

## Migration order

Place SQL migrations under `database/migrations/` as the feature modules are implemented.

| Planned file | Owner | Tables |
| --- | --- | --- |
| `001_users.sql` | Developer 1 | `users` |
| `002_surveys.sql` | Developer 2 | `surveys`, `questions` |
| `003_responses.sql` | Developer 3 | `participation`, `responses`, `answers` |

Test migrations in numeric order on a clean local database with synthetic fixtures. Add a new migration for changes after merging.
