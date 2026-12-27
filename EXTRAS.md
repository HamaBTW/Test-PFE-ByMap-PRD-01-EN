# Extra work

| | |
|---|---|
| Live demo | <https://test-pfe-bymap-prd-01-en.tache-lik.tn> |
| Repository | <https://github.com/HamaBTW/Test-PFE-ByMap-PRD-01-EN> |
| Demo video | <https://youtu.be/cL0Ye9lri-U> |

What this project contains beyond the required core of the brief (C1 to C6 in [CONTEXT.md](CONTEXT.md)).
The core was finished first. How AI was used for all of it is declared in the [README](README.md#use-of-ai).

## Extensions from the brief

The brief asks for one or two of three. E2 (control group) was left out on purpose.

| Extension | What was done | Where |
|---|---|---|
| E1. Simulated campaign | Target a city or zone, compute the audience, respect quiet hours and the cap of 2 per 24 h, show the send plan. Nothing is sent | [send-plan.ts](api/src/services/send-plan.ts), Campaigns page |
| E3. Continuous integration | Lint, tests and build of both projects on each push. The first run on GitHub passed | [ci.yml](.github/workflows/ci.yml) |

## Points the brief calls a plus

- **One command to run everything:** `docker compose up --build` starts the database, demo data, API and interface.

## Not asked for

### Database

- **Your own MongoDB:** one line in `.env` switches from the bundled database to another, local or online.
- **Clear refusals at startup:** a standalone server, a missing database name or a database holding other data each
  give a message that says what to do.
- **Seed file:** [database/seed.mongodb.js](database/seed.mongodb.js) loads the demo data without the app. Dates are
  relative to the day of loading, and it contains no password.

### Hosting

- **Online:** <https://test-pfe-bymap-prd-01-en.tache-lik.tn>, on my own server.
- **Continuous deployment:** on each push to `main`, GitHub Actions runs the checks, builds and publishes the Docker images,
  then calls a Dokploy webhook. The steps are in [HOSTING.md](HOSTING.md).
- **Nothing broken goes online:** if a check fails, no image is published. If Dokploy refuses the webhook, the workflow fails visibly.
- **Light on the server:** it builds nothing and opens no port for the app.
- **Sign-in limit behind two proxies:** `TRUST_PROXY` makes it count each visitor, not the proxy, and a faked address is ignored.
- **Shares a server safely:** the API has its own network name, so another app's `api` service is never called by mistake.
- **Recovers alone:** containers restart after a reboot, and Nginx finds the API again if its address changes.

### Demo video

- **A motion-graphics demo of under 3 minutes:** real screens of the console with demo data, then the tests, the deployment and
  the public site. The brief makes a video optional; the animation, voice-over and sound are extra.
- **Made using AI,** under my direction: Claude for the animation code, ElevenLabs for the voice and sound effects. See
  [Use of AI](README.md#use-of-ai).

### Reliability and security

- **All or nothing:** a decision, the closing of the reports and the log entry are saved in one transaction.
- **Two moderators at once:** one decision succeeds; the other person is told theirs was not saved.
- **Log protected twice:** the API has no route to change it, and the data model refuses changes too.
- **Role checked on each request:** a role change applies at once, even to an open session.
- **Sign-in protection:** attempts are limited, and an unknown email gets the same answer as a wrong password.
- **Strict input:** an unknown or mistyped filter is refused instead of being ignored.
- **Browser protection:** a content security policy allows only the site's own scripts.

### Interface

- **Keyboard:** a report can be opened and decided without a mouse, and focus follows each step.
- **Filters kept in the URL:** refresh, the Back button and shared links work.
- **Before confirming,** the moderator sees how many reports the decision will close.
- **Small screens:** the pages adapt to a phone width.
- **Statistics chart** with the same figures in a table.

### Tests

- **81 automated tests** (72 for the API, 9 for the interface). The brief asks for at least 5.
- **API tests use a real MongoDB,** so queries and transactions are really exercised.
- **Checking the tests themselves:** 14 bugs were planted on purpose in a copy of the code; the tests caught all 14.

## Not done

- E2, the control group.
- A test with a real MongoDB Atlas cluster.

The other limits are in the [README](README.md#known-limits).
