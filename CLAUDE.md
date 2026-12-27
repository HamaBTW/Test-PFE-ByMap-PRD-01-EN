# CLAUDE.md

ByMap moderation console: a selection test for a final-year internship. Express API, MongoDB,
Angular interface. The candidate must explain every choice in an interview, so clear and simple
code matters more than clever code.

@CONTEXT.md
@rules.md

## Before starting work

- Read [roadmap.md](roadmap.md) and work on the first unfinished batch, unless asked otherwise.
- Read the assumptions, schema and API table in [README.md](README.md) before touching the data or routes.
- If documents disagree: the PDF brief, then `CONTEXT.md`, `rules.md`, `README.md`, `roadmap.md`.

## While working

- Do one roadmap task at a time. Do not start an extension before batch 7 is done.
- When the brief is unclear, choose the simplest reasonable reading, add it to the README
  assumptions and tell the user.
- Ask before changing the stack, the scope, the chosen extensions or an existing assumption.
- Explain non-obvious choices to the user in plain words, so they can defend them.
- Write code, comments and documentation in English.

## Never

- Write a secret or password in a tracked file. `.env.example` keeps secret values empty.
- Add a way to change or delete audit log entries.
- Rely on Angular alone for a permission check.
- Say something works without having run it.
- Commit, push, publish the repository or send the submission email unless the user asks.

## Before saying a task is done

1. Run lint, tests and build for each project you changed, and report failures as they are.
2. Go through the checklist in section 4 of `rules.md`.
3. Tick the finished steps in `roadmap.md`.
4. Update the README, including "Use of AI" when AI wrote a meaningful part.

## Commands

Everything, from the root (needs `.env`, see the README): `docker compose up --build`, then <http://localhost:8080>.

In `api/` or `web/`:

| Command | `api/` | `web/` |
|---|---|---|
| Lint | `npm run lint` | `npm run lint` |
| Test | `npm test` | `npm test` |
| Build | `npm run build` | `npm run build` |
| Develop | `npm run dev` (port 3000) | `npm start` (port 4200) |
| Load or reset demo data | `npm run seed`, `npm run seed:reset` | - |
| Rewrite `database/seed.mongodb.js` | `npm run seed:export` | - |

The API tests and `npm run dev` need MongoDB as a replica set, because decisions use transactions.
`MONGO_URI` in `.env` may point to a real external database: check it before `seed:reset`, which deletes its data.
