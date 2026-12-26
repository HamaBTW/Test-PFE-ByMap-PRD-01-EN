# App context: Small moderation and campaign console

Markdown version of `Test-PFE-ByMap-PRD-01-EN.pdf` (ByMap, PFE 2027 selection test, PRD-01).
This file records only what the brief asks for. Our own interpretations are in the
[README assumptions](README.md#assumptions). If this file and the PDF disagree, the PDF wins.

The IDs (`C1`, `E1`, ...) are not in the PDF. They were added so the roadmap can refer to each requirement.

| | |
|---|---|
| Related PFE subject | Back-office v2: moderation, analytics and notification campaigns (PRD-01) |
| Expected effort | 1.5 to 2 days of actual work |
| Deadline | 7 calendar days from receiving the email that sends the task |
| To deliver | GitHub repository |
| Where | Remote, with your own tools. No access to ByMap's systems is needed |

## 1. Context

ByMap is a Tunisian app born in Sidi Bouzid. It connects residents with the places, shops and
offers of their city. Every post is tied to a place, and the map and the feed show what is
happening around you. Shops publish their offers and coupons there.

The team runs the app from a web dashboard (cities, zones, coupons, settings). The PFE subject
turns it into a real control room: handling reports, understanding usage and targeting
notifications better. This test reproduces a small part of it, on self-generated data.

## 2. What to build

A small web console for handling reports on posts and keeping a complete record of every action:

- **Node.js / Express** API
- **MongoDB** database
- **Angular** (TypeScript) interface

## 3. Core (required)

### C1. Demo data

- A seed script creates at least 3 cities, 10 zones, 50 users, 200 posts and 60 reports.
- Reports are spread over 30 days.
- Report reasons: spam, scam, hateful content, other.
- The collection schema is described in the README.

### C2. REST API

- List reports: filters by status, reason and city; pagination; oldest first.
- View a report with its post.
- Decide: dismiss, remove the post, warn the author or suspend the author.
- A decision requires a written reason.
- A decision on a post closes all open reports on that post.

### C3. Roles and audit log

- JWT authentication and two roles: admin and moderator.
- Only an admin can suspend an account and read the log.
- Every action is logged: who, what, when, state before and after.
- The log cannot be changed through the API.

### C4. Angular interface

- Moderation queue: list, filters, detail, a decision in three clicks at most.
- Audit log page.
- Statistics page: reports received and handled per day and per city, average handling time.

### C5. Tests

- At least 5 automated API tests (Jest or Vitest with Supertest).
- At least one of them is a permissions test.

### C6. README

- Step-by-step install and run (a single Docker Compose command is a plus).
- Demo accounts.
- Technical choices.
- Known limits.
- The "Use of AI" paragraph.

## 4. Extensions (optional)

The core is expected from every candidate. Extensions are expected from master's and engineering
students, and count in favour of licence students. **Pick one or two, not all of them.**

- **E1. Simulated notification campaign** (nothing really sent): create a campaign targeted by city
  or zone, compute the audience, respect quiet hours (10 pm to 8 am, Tunis time) and a cap of
  2 notifications per user per 24 h, then produce the send plan. Unit tests for quiet hours and the cap.
- **E2. Control group**: hold out 10% of the audience reproducibly and explain how you would
  measure the campaign's effect.
- **E3. Continuous integration** with GitHub Actions (lint, tests, build).

## 5. Deliverables

- **D1.** A public GitHub repository with the API, the interface, the seed script and the tests.
- **D2.** The README described in C6.
- **D3.** Optional: a demo video of 3 minutes at most (link in the README).

## 6. How to submit

Reply to the email that sent the task, before the deadline, with:

- subject line: `[Test PFE ByMap] PRD-01 – First name Last name`;
- the link to the public GitHub repository. The last commit made before the deadline is the one assessed;
- two or three sentences on what was done, what is missing and what you would do with more time.

If the repository cannot be made public, say so in the reply; ByMap will say which account to invite.

## 7. Rules of the test

- **Language:** the test exists in French and English; both ask for the same work. The README,
  report and documentation may be in either language.
- **Individual work.** Research is free; cite your sources.
- **AI assistants are allowed** if their use is declared in a short "Use of AI" paragraph (README or
  report). Each choice must be explained in the interview.
- **Data:** only synthetic, public or self-made data. No real personal data. Respect and cite the
  licences of datasets and assets.
- **Secrets:** no API key or password in the repository (use a `.env` file and a `.env.example`).
- **Assumptions:** if something is ambiguous, make a reasonable assumption and write it down.
  Questions may also be asked by replying to the email.
- **Quality over quantity:** a clean, tested and well-explained core beats a broad, fragile
  delivery. Do not go far beyond the stated effort.
- **Next step:** the work is the basis of the interview: a 10-minute presentation, then a
  discussion of the choices.

## 8. Assessment

Marked with this grid, taking the candidate's level (licence, master's or engineering) into account.

| Criterion | Weight |
|---|---|
| Working core: the queue, the decisions and the statistics work | 30% |
| Code and architecture quality (API, models, components) | 20% |
| Security: authentication, permissions, audit log | 15% |
| Automated tests | 15% |
| Interface: clarity and ease of use of the moderation queue | 10% |
| README and explanation of choices | 10% |
| **Total** | **100%** |
