# Days 1–2 common setup

- [x] React/Vite and Express/npm workspace scaffold
- [x] Development proxy, API liveness and PostgreSQL readiness endpoints
- [x] Environment template, Git exclusions and local Git repository
- [x] Module ownership, migration slots and proposed shared API contract
- [x] Install dependencies and verify frontend build and backend smoke test
- [x] Start local PostgreSQL and verify readiness with a real connection
- [ ] Publish the shared repository and have all three developers verify their local setup
- [ ] Confirm the proposed survey and publication rules with the team

## Local verification

On 10 December 2026, a clean install from the lockfile, the frontend production build, and the backend smoke test passed in `D:\Tntra Survey`. The Vite dev proxy returned 200 from `/api/ready` against a real PostgreSQL database, and the API returned 200 from `/api/health`.

This workstation uses the `tntra-pulse-postgres` Docker container with a named data volume and a loopback binding on port 5433. The local connection settings are in Git-ignored `server/.env`.

The shared repository still needs a team destination. Each developer still needs to verify their own checkout, and the team needs to confirm the proposed survey and results-publication rules.
## Proposed API contract

| Role | Endpoints | Owner |
| --- | --- | --- |
| Invited user | POST /api/auth/login | 1 |
| Admin | GET /api/users, POST /api/users, PATCH /api/users/:id | 1 |
| HR | POST /api/surveys, PATCH /api/surveys/:id, PUT /api/surveys/:id/questions | 2 |
| HR | POST /api/surveys/:id/publish, /close, /reopen under the same survey path | 2 |
| Employee, HR | GET /api/surveys, GET /api/surveys/:id, scoped by role | 2 |
| Employee | POST /api/surveys/:id/submissions | 3 |
| HR | GET /api/surveys/:id/responses, GET /api/surveys/:id/analytics | 3 |
| HR | POST /api/surveys/:id/results/publish | 3 |
| Employee | GET /api/surveys/:id/results, GET /api/results/trends | 3 |

Use JSON error bodies shaped as `{ "error": { "code": "...", "message": "..." } }`. Use 400 for invalid input, 401 for missing or invalid authentication, 403 for insufficient role, 404 for resources that are missing or hidden from the caller, and 409 for duplicate submissions or incompatible lifecycle changes. Developer 1 supplies the authentication and role middleware. Developer 2 supplies survey state and question validation rules. Developer 3 uses those contracts to validate submissions and compute eNPS.

Calculate eNPS as 100 × (promoters − detractors) / valid scores. Promoters score 9–10, passives 7–8, and detractors 0–6. Propose a minimum of five valid scores before publishing an eNPS result. Employee results expose published aggregates. HR response views omit account identities.
