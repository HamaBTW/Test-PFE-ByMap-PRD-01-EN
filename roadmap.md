# Roadmap

Work is split into **batches**, then **tasks**, then **steps**. Finish a batch, including its
"Done when" check, before starting the next. IDs such as `C2` refer to [CONTEXT.md](CONTEXT.md).

- **Total effort from the brief:** 1.5 to 2 days
- **Email received on:** Wednesday 23 December 2026, 10:38
- **Deadline (received + 7 calendar days):** Wednesday 30 December 2026, 10:38

| Batch | Goal | Covers | Status |
|---|---|---|---|
| 0 | Project documents | - | To review |
| 1 | Project setup | C6 | Done |
| 2 | Data and seed | C1 | Done |
| 3 | Sign-in and roles | C3 | Done |
| 4 | Reports, decisions and audit log | C2, C3, C5 | Done |
| 5 | Statistics API | C4 | Done |
| 6 | Angular interface | C4 | Done |
| 7 | Core check | C1 to C6 | Done |
| 8 | Extensions | E1, E3 | Done |
| 9 | Delivery | D1 to D3 | To do |

**If time runs short:** cut batch 8 first (E1 before E3), then the video. Never cut batch 7 or 9.

## Batch 0: Project documents

- [x] Convert the brief to [CONTEXT.md](CONTEXT.md)
- [x] Draft the README, rules, roadmap and CLAUDE.md
- [ ] Review the [assumptions](README.md#assumptions) and technical choices; change any you would not defend
- [ ] Confirm the extensions (proposed: E1 and E3)
- [x] Fill in the deadline above

## Batch 1: Project setup

**1.1 Repository**
- [x] Initialise Git; add `.gitignore` covering `.env`, `node_modules` and build output
- [x] Add `.env.example` with secret values left empty

**1.2 API skeleton**
- [x] Create `api/` with Express, TypeScript, lint and Vitest
- [x] Check environment variables at startup
- [x] Separate the app from server startup so Supertest can load it
- [x] Add a health route and a shared error handler

**1.3 Interface skeleton**
- [x] Create `web/` with a current stable Angular version and routing
- [x] Send `/api` calls to the API in development

**1.4 Docker Compose**
- [x] Run MongoDB as a single-node replica set, needed for transactions
- [x] Add the API and interface, with health checks for start order

**Done when:** one command starts all three, and the health route answers.

## Batch 2: Data and seed (C1)

**2.1 Models**
- [x] Create the core models from the README schema: cities, zones, staff, users, posts, reports, audit log
- [x] Add indexes for status, reason, city and creation date
- [x] Block updates and deletions in the audit log model

**2.2 Seed script**
- [x] Generate at least 3 cities, 10 zones, 50 users, 200 posts and 60 reports, the same on every run
- [x] Spread reports over 30 days and all four reasons
- [x] Put several open reports on some posts, to show grouped closing
- [x] Close part of the reports, with matching decisions and log entries, so statistics have content
- [x] Create the admin and moderator from the `.env` passwords
- [x] Skip loading if data exists; provide a separate reset command

**Done when:** the counts are checked in the database and a second start creates no duplicates.

## Batch 3: Sign-in and roles (C3)

**3.1 Authentication**
- [x] Add login with hashed passwords and a JWT that expires
- [x] Give the same error for an unknown email and a wrong password
- [x] Limit repeated attempts

**3.2 Permissions**
- [x] Add middleware that checks the token, and another that checks the role
- [x] Protect every route except login and health

**3.3 Tests**
- [x] Valid login, wrong password, missing token and invalid token

**Done when:** the tests pass and no protected route answers without a token.

## Batch 4: Reports, decisions and audit log (C2, C3, C5)

**4.1 Read reports**
- [x] List with status, reason and city filters, pagination and total, oldest first
- [x] Return a report with its post, author and number of open reports on that post
- [x] Return the cities for the filter

**4.2 Decide**
- [x] Validate the action and the written reason
- [x] Refuse suspension by a moderator
- [x] Apply the effect: none, post removed, warning added or author suspended
- [x] Close all open reports on the post
- [x] Save the log entry (who, what, when, before, after) in the same transaction
- [x] Answer `409` if the report is already closed, including when two people decide at once

**4.3 Read the log**
- [x] Add the paginated, admin-only route; add no write route

**4.4 Tests** (the brief asks for at least 5 in total)
- [x] Filters, pagination and order
- [x] Each of the four decisions and its effect
- [x] Missing or blank reason refused
- [x] All open reports on the post closed, reports on other posts untouched
- [x] **Permissions:** a moderator gets `403` for suspension and for the log, and nothing changes
- [x] Log entry has all its fields; attempts to update or delete it fail
- [x] Second decision on the same report refused

**Done when:** all tests pass and every rule in [rules.md](rules.md) about decisions has a test.

## Batch 5: Statistics API (C4)

- [x] Reports received and handled per day, in Tunis time, including days with zero
- [x] Reports received and handled per city
- [x] Average handling time, with a clear result when nothing has been handled
- [x] Test the figures on a small known data set, including a report close to midnight

**Done when:** the figures match a manual count.

## Batch 6: Angular interface (C4)

**6.1 Base**
- [x] Login page, token handling, sign-out and return to login when the session expires
- [x] Navigation that fits the role, and a guard on the admin page

**6.2 Moderation queue** (the interface criterion focuses on this page)
- [x] List with filters and pagination, kept in the URL
- [x] Detail panel beside the list: report, post, author, other open reports
- [x] Decision: open the report, choose the action, confirm; focus moves to the reason field by itself
- [x] Hide suspension from moderators
- [x] After a decision, show the result and refresh the list
- [x] Explain clearly when someone else has already handled the report

**6.3 Audit log**
- [x] Paginated table with who, what, when and reason, plus a readable before and after

**6.4 Statistics**
- [x] Received and handled per day, the same per city, and average handling time

**6.5 Finish**
- [x] Loading, empty and error states on every page
- [x] Check keyboard use, contrast and a narrow screen

**Done when:** both roles can complete their work in the browser and a decision takes three clicks at most.

## Batch 7: Core check (C1 to C6)

- [x] Go through C1 to C6 in the running app, line by line
- [x] Run lint, tests and build for both projects
- [x] Complete the README: real commands and URLs, schema, choices, limits, use of AI; remove _(planned)_ marks
- [x] Follow the README from a fresh clone
- [x] Commit a version that could be submitted as it is

**Done when:** the core could be delivered today.

## Batch 8: Extensions (one or two at most)

Proposed: **E3** because it is small and protects the core, and **E1** because it matches the PFE
subject. E2 is left out because it depends on E1 and the brief asks for one or two.

**8.1 Continuous integration (E3)**
- [x] Run lint, tests and build for `api/` and `web/` on each push and pull request
- [x] Check a passing run on GitHub

**8.2 Simulated campaign (E1)**
- [x] Create a campaign for a city or zone, and record it in the audit log
- [x] Compute the audience without suspended users
- [x] Move sends planned from 22:00 to before 08:00, Tunis time, to 08:00
- [x] Limit each user to 2 notifications in any 24 hours, across campaigns
- [x] Produce the send plan: who, when, and why a user was delayed or skipped
- [x] Unit test 21:59, 22:00, midnight, 07:59 and 08:00
- [x] Unit test the cap: second accepted, third refused, accepted again after 24 hours
- [x] Add a simple page to create a campaign and view its plan, marked as a simulation

**8.3 External database** (added on request, not in the brief)
- [x] Choose the bundled or an external MongoDB with `MONGO_URI` in `.env`
- [x] Refuse a standalone server or an address without a database name, with a clear message
- [x] Provide the demo data as a script for `mongosh`, without passwords
- [x] List the work beyond the core in [EXTRAS.md](EXTRAS.md)
- [ ] Try it with a real Atlas cluster

**8.4 Hosting on Dokploy** (added on request, not in the brief)
- [x] Prepare the Compose file and Nginx for a second proxy and a shared server
- [x] Build and publish the images in GitHub Actions, then call the Dokploy webhook
- [x] Test behind a local Traefik, with a local registry and a stand-in webhook
- [x] Write [HOSTING.md](HOSTING.md)
- [x] Make the images public
- [x] Deploy on the VPS and add the address to the README
- [x] Add the `DOKPLOY_WEBHOOK_URL` secret and see a push go online by itself

**Done when:** the new tests pass and the core still works.

## Batch 9: Delivery (D1 to D3)

**9.1 Final checks**
- [ ] Search the files and the whole Git history for secrets and real personal data
- [ ] Reread the README against the finished app
- [ ] Optional: record a demo of 3 minutes at most and link it in the README

**9.2 Publish**
- [x] Push to a public GitHub repository and open it while signed out
- [ ] Run a fresh clone of the public repository

**9.3 Submit** (done by the candidate)
- [ ] Reply to the original email before the deadline
- [ ] Subject: `[Test PFE ByMap] PRD-01 – First name Last name`
- [ ] Include the repository link and two or three sentences: done, missing, with more time
- [ ] Push nothing after the deadline

**9.4 Prepare the interview**
- [ ] Prepare a 10-minute presentation with a live demo
- [ ] Practise explaining the transaction, the permissions, the audit log and each assumption
