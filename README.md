# ByMap moderation console

A small web console for handling reports on posts and keeping a complete record of every action.
Built for the ByMap PFE 2027 selection test (PRD-01) with Node.js / Express, MongoDB and Angular.

**Live demo:** <https://test-pfe-bymap-prd-01-en.tache-lik.tn>. The passwords are sent to ByMap by email, not published here.

**Demo video (2 min 47 s):** <https://youtu.be/cL0Ye9lri-U>

| Document | Content |
|---|---|
| [CONTEXT.md](CONTEXT.md) | The brief: what ByMap asks for |
| [rules.md](rules.md) | What to do, what not to do |
| [roadmap.md](roadmap.md) | Batches, tasks and steps, with progress |
| [EXTRAS.md](EXTRAS.md) | Work done beyond the required core |
| [HOSTING.md](HOSTING.md) | How to put the console online with Dokploy |
| [CLAUDE.md](CLAUDE.md) | Instructions for the AI assistant |

## Features

- Moderation queue with filters, pagination, report detail and a decision in three clicks at most
- Four decisions: dismiss, remove the post, warn the author, suspend the author (admin only)
- Audit log that the API can only add to, readable by admins only
- Statistics: reports received and handled per day and per city, average handling time
- Extension E1: simulated notification campaign with quiet hours and a cap per user
- Extension E3: GitHub Actions workflow (lint, tests, build)
- Works with the bundled MongoDB or your own, local or online, chosen in `.env`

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

Requirement: Node.js 24.15 or later. MongoDB still runs in Docker here; to use another one, see the next section
and skip the first command. Create `.env` as above, then:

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

### Use your own MongoDB

Put its address in `MONGO_URI` in `.env`, then start the app as usual. Leave it empty to use the bundled database.

| Database | `MONGO_URI` |
|---|---|
| Bundled (default) | empty |
| Online, such as MongoDB Atlas | `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/bymap` |
| On this computer, app in Docker | `mongodb://host.docker.internal:27017/bymap?directConnection=true` |
| On this computer, app outside Docker | `mongodb://localhost:27017/bymap?directConnection=true` |

```bash
docker compose up --build --scale mongo=0   # does not start the bundled MongoDB
```

- **Name a database used by nothing else** (`bymap` above). The app refuses an address without a name.
- **Encode special characters in the password**, for example `%40` for `@` and `%24` for `$`.
- **With Atlas**, allow your IP address under Network Access. Atlas is already a replica set.
- **A MongoDB installed on your computer is usually standalone**, and the app stops with a message saying so, because
  decisions need transactions. To make it a replica set, add these lines to `mongod.cfg` (Windows) or
  `mongod.conf`, restart MongoDB, then run `rs.initiate()` once in `mongosh`:

  ```yaml
  replication:
    replSetName: rs0
  ```

### Host it online

Each push to `main` goes online by itself: GitHub Actions runs the checks, builds the two Docker images, publishes them on
`ghcr.io` and calls a Dokploy webhook. The server only downloads and starts them, with `docker-compose.prod.yml`.
[HOSTING.md](HOSTING.md) is the step-by-step guide: images, Dokploy, domain with HTTPS, webhook and common problems.

### Load the demo data

An empty database is filled automatically when Docker Compose starts, or with `npm run seed` in `api/`.
A database that holds other data is refused, never mixed.

The same data is also in a file, [database/seed.mongodb.js](database/seed.mongodb.js). MongoDB does not run SQL:
this script is its equivalent of a `.sql` seed file. Load it into an empty database with `mongosh`, before starting the app:

```bash
mongosh "YOUR_MONGO_URI" database/seed.mongodb.js

# without mongosh installed (for a local database, use the host.docker.internal address)
docker run --rm -v "${PWD}/database:/database:ro" mongo:8.0 mongosh "YOUR_MONGO_URI" /database/seed.mongodb.js
```

The file contains no password. The two demo accounts receive the ones from `.env` when the app starts with Docker
Compose, or with `npm run seed`. Until then nobody can sign in. `npm run seed:export` writes the file again after a
change to the demo data.

`npm run seed:reset` **deletes everything** in the app's collections of the database in `MONGO_URI`, including an online one.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@bymap.example` | `SEED_ADMIN_PASSWORD` in your `.env` |
| Moderator | `moderator@bymap.example` | `SEED_MODERATOR_PASSWORD` in your `.env` |

The brief forbids passwords in the repository, so you choose them in `.env` before the first start.

## Tests

```bash
cd api && npm install && npm test   # 72 tests: API, permissions, audit log, campaign rules, seed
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
  seed/         Demo data, and its export to database/
api/tests/      Supertest tests on a real MongoDB
database/       Demo data as a mongosh script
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

## Extra work

Beyond the required core. [EXTRAS.md](EXTRAS.md) has the full list.

| Area | What was added |
|---|---|
| Extension E1 | Simulated campaign: audience by city or zone, quiet hours, cap of 2 per user per 24 h, send plan |
| Extension E3 | GitHub Actions workflow: lint, tests and build |
| Setup | One Docker Compose command starts everything |
| Database | Your own MongoDB, local or online, from `.env`; demo data as a `mongosh` script |
| Hosting | Continuous deployment to a VPS with Dokploy: images built by GitHub Actions, then a webhook. Nothing goes online if a test fails |
| Demo video | Under 3 minutes, with motion graphics: real screens of the console, the deployment and a voice-over. Optional in the brief, made with AI tools ([details](#use-of-ai)) |
| Reliability | A decision and its log entry are saved together or not at all; two moderators deciding at once are handled |
| Security | Limited sign-in attempts, role checked on every request, unknown filters refused, content security policy |
| Interface | Full keyboard use, filters kept in the URL, phone-size layout |
| Tests | 81 automated tests where the brief asks for 5; 14 bugs planted on purpose were all caught |

## Technical choices

| Choice | Why |
|---|---|
| TypeScript in the API as well as Angular | One language and typed models across the project |
| Mongoose | Schemas and validation stay in one place |
| Decision and audit entry in one MongoDB transaction | An action cannot be saved without its log entry, or the reverse. It needs a replica set, so Compose runs a single-node one, and an external database must be one too |
| Role read from the database on each request | A role change applies at once, even to a session already open. It costs one small query |
| Session token in `sessionStorage` | Survives a refresh and disappears with the tab. A script injected in the page could read it, so Nginx sends a content security policy that allows only the site's own scripts |
| Campaign rules as pure functions (`send-plan.ts`) | Quiet hours and the cap are tested without a database |
| No interface or chart library | The console has five pages and one simple chart, drawn in SVG with a table as an alternative |
| Images built by GitHub Actions, not on the server | A small VPS is enough, and what goes online has passed the tests |
| Vitest with Supertest, on a temporary MongoDB replica set | Tests exercise real queries and transactions |
| Startup check that MongoDB is a replica set | A standalone server would accept sign-in and fail only at the first decision |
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
- An external database was tested with replica sets in Docker, with and without a password, but not with Atlas itself.
- Compose alone has no HTTPS: a proxy such as Dokploy's adds it. There are no automatic backups, and the bundled MongoDB has no password (it is reachable only from the machine that runs it).

## Use of AI

I used Claude (Anthropic), through Claude Code, as a coding assistant and directed its work:

- **Framework first.** Before any code, I had the brief turned into a written context ([CONTEXT.md](CONTEXT.md)), rules on what
  to do and not to do ([rules.md](rules.md)), and a roadmap in batches, tasks and steps ([roadmap.md](roadmap.md)).
  Claude had to follow them throughout, including the layered architecture: thin routes, business rules in services.
- **My requests along the way.** I asked for a full test campaign once the console was built, which led to several fixes, then
  for the external database, the seed file and the presentation of the extra work.
- **What Claude wrote.** Working from these instructions, Claude proposed the detailed design and wrote most of the code, tests,
  configuration and documentation.
- **How it was checked.** Automated tests, lint and builds, plus use of the console in a browser with both roles. Claude ran
  these checks at my request.
- **Demo video.** I made the demo video using AI. I set the brief, supplied my photo and the deployment screenshots, and directed
  the changes. Claude wrote the narration and the motion graphics in code (Remotion), recorded the screens and generated the music
  with a script. The voice is synthetic, not mine: it and the sound effects come from ElevenLabs.

## Sources and licences

The demo data is generated by `api/src/seed/demo-data.ts`. Users, shops and posts are invented; only city and district
names are real. The icon was drawn for this project. No external dataset, image or font is used
in the application. The demo video uses the Manrope font (SIL Open Font License) and my own photo.

Main libraries, used through npm: Angular, Express, Mongoose, Zod, jsonwebtoken, bcryptjs, Helmet, express-rate-limit,
Vitest, Supertest and mongodb-memory-server. The small random generator in the seed is the public-domain "mulberry32".
