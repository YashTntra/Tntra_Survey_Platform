# Tntra Pulse

Shared foundation for the Tntra Survey project. Each developer runs React, Express and PostgreSQL locally with synthetic data.

## Run locally

1. Install Node.js 22.12+ and PostgreSQL.
2. Run `npm ci` from the repository root.
3. Create a local database with `createdb -U postgres tntra_pulse`. Copy `server/.env.example` to `server/.env` and set the local connection string. Keep credentials out of Git.
4. Run `npm run dev -w server` and `npm run dev -w client` in separate terminals. Open the Vite URL printed in the terminal.
5. Check `http://localhost:3000/api/health` for API liveness and `http://localhost:3000/api/ready` for database connectivity. Readiness returns 503 when PostgreSQL cannot be reached.
6. Run `npm test` and `npm run build` before opening a PR.

### Database on this workstation

The `tntra-pulse-postgres` Docker container already provides the `tntra_pulse` database at `127.0.0.1:5433`. Its data lives in the `tntra-pulse-postgres-data` Docker volume. Start Docker Desktop and run `docker start tntra-pulse-postgres` if the container is stopped. The existing `server/.env` points to it.

## Module boundaries

| Developer | Owns | Feature branch |
| --- | --- | --- |
| 1 | Invited accounts, authentication and role checks | feature/identity |
| 2 | Survey questions and draft, publish, close and reopen operations | feature/survey-engine |
| 3 | Submissions, HR response review and aggregate analytics | feature/responses-analytics |

Use routes → controllers → services → repositories for backend modules. Mount endpoints below `/api`. Use authenticated roles `admin`, `hr`, and `employee`. Coordinate test fixtures and route contracts before adding module code. Use test doubles for auth only within tests. Demo each module and have another developer review its PR before merging into the shared branch.

See [the common setup checklist](docs/COMMON_SETUP.md) and [migration ownership](database/migrations/README.md).
