# ByMap moderation console

A small web console for handling reports on posts and keeping a complete record of every action.
Built for the ByMap PFE 2027 selection test (PRD-01) with Node.js / Express, MongoDB and Angular.

| Document | Content |
|---|---|
| [CONTEXT.md](CONTEXT.md) | The brief: what ByMap asks for |
| [rules.md](rules.md) | What to do, what not to do |
| [roadmap.md](roadmap.md) | Batches, tasks and steps, with progress |
| [CLAUDE.md](CLAUDE.md) | Instructions for the AI assistant |

## Features

- Moderation queue with filters, pagination, report detail and a decision in three clicks at most
- Four decisions: dismiss, remove the post, warn the author, suspend the author (admin only)
- Audit log that the API can only add to, readable by admins only
- Statistics: reports received and handled per day and per city, average handling time
- Extension E1: simulated notification campaign with quiet hours and a cap per user
- Extension E3: GitHub Actions workflow (lint, tests, build)

## Install and run

Requirement: Docker with Docker Compose.

1. Clone the repository and open its folder.
2. Copy `.env.example` to `.env`.
3. Fill in the three empty values in `.env`: `JWT_SECRET` (at least 32 characters), `SEED_ADMIN_PASSWORD` and `SEED_MODERATOR_PASSWORD` (at least 8 characters each).
4. Start everything:

   ```bash
   docker compose up --build
   ```

5. Open <http://localhost:8080> and sign in with a demo account.

This starts MongoDB, loads the demo data if the database is empty, then starts the API and the interface.
If port 8080 is taken, change `WEB_PORT` in `.env`.

To start again with fresh demo data, or after changing a demo password (this deletes the local database):

```bash
docker compose down -v
docker compose up --build
```

### Run the API and interface without Docker

Requirement: Node.js 24.15 or later. MongoDB still runs in Docker, because it must be a replica set.
Create `.env` as above, then:

```bash
docker compose up -d --wait mongo

cd api
npm install
npm run seed        # "npm run seed:reset" replaces existing data
npm run dev         # http://localhost:3000

# in a second terminal
cd web
npm install
npm start           # http://localhost:4200
```

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bymap.example` | `SEED_ADMIN_PASSWORD` in your `.env` |
| Moderator | `moderator@bymap.example` | `SEED_MODERATOR_PASSWORD` in your `.env` |

The brief forbids passwords in the repository, so you choose them in `.env` before the first start.

## Tests

```bash
cd api && npm install && npm test   # 62 tests: API, permissions, audit log, campaign rules
cd web && npm install && npm test   # 9 tests: decision form, report panel, chart, formatting
```

`npm run lint` and `npm run build` work in both folders.

The first API run downloads MongoDB 8.0 (about 750 MB on Windows). To avoid the download, use the Docker one:

```bash
docker compose up -d --wait mongo
# PowerShell: $env:TEST_MONGO_URI = "mongodb://localhost:27018/?replicaSet=rs0&directConnection=true"
export TEST_MONGO_URI="mongodb://localhost:27018/?replicaSet=rs0&directConnection=true"
npm test
```

Each test file creates its own temporary database and deletes it afterwards, so the demo data is not touched.

## Architecture

```text
api/src/
  routes/       Validate the request, call a service, return the result
  services/     Business rules (decision.service.ts is the central one)
  models/       Mongoose schemas and indexes
  middleware/   Token check, role check, errors
  seed/         Demo data
api/tests/      Supertest tests on a real MongoDB
web/src/app/
  core/         Session, route guards, API types
  shared/       Pager, error message
  pages/        login, queue, stats, audit-log, campaigns
```

In Docker, Nginx serves the interface and forwards `/api` to the API, so both share one address.

**How a decision works.** In one MongoDB transaction, the API checks that the report is still open, applies the
effect, closes every open report on the post and writes the audit entry. If one step fails, nothing is saved.
If two people decide at the same time, one succeeds and the other gets `409 Conflict`.

### API

| Method and path | Access | Purpose |
|---|---|---|
| `POST /api/auth/login` | Public | Get a JWT |
| `GET /api/health` | Public | Check that the API and database are ready |
| `GET /api/cities` | Admin, moderator | Cities with their zones |
| `GET /api/reports` | Admin, moderator | List: `status`, `reason`, `cityId`, `page`, `limit`; oldest first |
| `GET /api/reports/:id` | Admin, moderator | A report with its post |
| `POST /api/reports/:id/decision` | Admin, moderator (suspend: admin only) | Body: `action`, `reason` |
| `GET /api/stats` | Admin, moderator | `from`, `to`, `cityId`. Figures per day and per city, average handling time |
| `GET /api/audit-logs` | Admin | Paginated log, read only |
| `POST /api/campaigns` | Admin | Extension E1: create a campaign and its send plan |
| `GET /api/campaigns` | Admin | Extension E1: the 50 latest campaigns |
| `GET /api/campaigns/:id` | Admin | Extension E1: read a campaign and its send plan |

### Collection schema

Every `...Id` field refers to the `_id` of another collection. Dates are stored in UTC.

| Collection | Main fields |
|---|---|
| `cities` | `name` |
| `zones` | `name`, `cityId` |
| `staff` | `email`, `passwordHash`, `role` (`admin`, `moderator`) |
| `users` | `displayName`, `zoneId`, `cityId`, `status` (`active`, `suspended`), `warningCount` |
| `posts` | `authorId`, `zoneId`, `cityId`, `placeName`, `content`, `status` (`published`, `removed`), `createdAt` |
| `reports` | `postId`, `reporterId`, `cityId`, `reason` (`spam`, `scam`, `hateful`, `other`), `status` (`open`, `dismissed`, `actioned`), `createdAt`, `closedAt`, `decision` (`action`, `reason`, `staffId`) |
| `auditLogs` | `actor` (`id`, `email`, `role`), `action`, `target`, `reason`, `before`, `after`, `createdAt` |
| `campaigns` (E1) | `title`, `message`, `target` (`type`, `id`, `name`), `scheduledAt`, `createdBy`, `createdAt` |
| `plannedNotifications` (E1) | `campaignId`, `userId`, `status` (`on_time`, `delayed`, `skipped`), `sendAt` |

## Technical choices

| Choice | Why |
|---|---|
| TypeScript in the API as well as Angular | One language and typed models across the project |
| Mongoose | Schemas and validation stay in one place |
| Decision and audit entry in one MongoDB transaction | An action cannot be saved without its log entry, or the reverse. It needs a replica set, so Compose runs a single-node one |
| Role read from the database on each request | A role change applies at once, even to a session already open. It costs one small query |
| Session token in `sessionStorage` | Survives a refresh and disappears with the tab. A script injected in the page could read it, so Nginx sends a content security policy that allows only the site's own scripts |
| Campaign rules as pure functions (`send-plan.ts`) | Quiet hours and the cap are tested without a database |
| No interface or chart library | The console has five pages and one simple chart, drawn in SVG with a table as an alternative |
| Vitest with Supertest, on a temporary MongoDB replica set | Tests exercise real queries and transactions |
| `staff` separate from `users` | Console accounts and app users have different fields and rules |
| `cityId` copied onto posts and reports | Filtering and statistics by city need no joins |

## Assumptions

The brief leaves these points open. Each one is a working choice, open to revision.

1. **Every decision closes all open reports on the post**, including a dismissal. They all get the same decision.
2. **One decision has one effect.** Warning or suspending the author does not remove the post.
3. **A closed report cannot be decided again.** The API answers `409 Conflict`. Reopening is out of scope.
4. **"Handled" means closed**, whether dismissed or actioned.
5. **Handling time** runs from the report's creation to its closing; open reports are excluded.
6. **Days are counted in Tunis time** (`Africa/Tunis`), including in the statistics.
7. **"Every action" means every action that changes data.** Reading pages and signing in are not logged.
8. **Moderators can see statistics.** The brief restricts only suspension and the log.
9. **"Suspend an account" applies to app users**, not to console staff.
10. **Three clicks** are counted from the queue: open the report, choose the decision, confirm. Typing the reason is not a click.
11. **Quiet hours** include 22:00 and end at 08:00, when sending is allowed again.
12. **The notification cap** uses a rolling 24-hour window, counted across all campaigns.
13. **Campaigns are admin only**, and suspended users are left out of the audience.
14. **A user over the cap is skipped**, not delayed to another day: a late offer may no longer be valid.
15. **An action with no effect is refused**: removing a removed post or suspending a suspended author.

## Known limits

- The log is protected in the API and the model. Someone with direct database access could still change it.
- Accounts come from the seed script; there is no sign-up, password reset or staff management.
- Signing out removes the token from the browser, but the token itself stays valid until it expires (8 hours).
- Failed sign-ins are counted in memory: the count restarts with the API and is not shared between several servers.
- Suspending an author has no effect on their other posts and open reports.
- Campaigns are simulated. Two campaigns created at the very same moment could exceed the cap for a user.
- The queue does not refresh by itself when a colleague handles a report; the conflict is shown when deciding.
- The Compose setup is for a local demo: no HTTPS, and MongoDB has no password (it is reachable only from your computer).

## Use of AI

Claude (Anthropic), through Claude Code, was used for most of this project: converting the brief to Markdown, the
design, the code of the API and interface, the tests, the Docker and CI files, and this documentation.
The result was checked by running the automated tests, lint and builds, and by using the console in a browser with both roles.

## Sources and licences

The demo data is generated by `api/src/seed/demo-data.ts`. Users, shops and posts are invented; only city and district
names are real. The icon was drawn for this project. No external dataset, image or font is used.

Main libraries, used through npm: Angular, Express, Mongoose, Zod, jsonwebtoken, bcryptjs, Helmet, express-rate-limit,
Vitest, Supertest and mongodb-memory-server. The small random generator in the seed is the public-domain "mulberry32".
