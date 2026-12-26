# Project rules

Rules marked **[Brief]** come from the ByMap test and are not negotiable.
The others are project choices that support them; change one only on purpose, and record why.

## 1. Rules to respect

### The test

- **[Brief]** Use Node.js / Express, MongoDB and Angular (TypeScript).
- **[Brief]** Individual work. The candidate must be able to explain every choice in the interview.
- **[Brief]** Declare AI use in the README and cite sources.
- **[Brief]** Use only synthetic, public or self-made data, and cite the licences of datasets and assets.
- **[Brief]** Keep keys and passwords out of the repository: `.env` for values, `.env.example` for names.
- **[Brief]** Write down every assumption (in the [README](README.md#assumptions)).
- **[Brief]** Quality over quantity: stay close to 1.5 to 2 days of work.
- **[Brief]** Pick one or two extensions, never all three.

### Behaviour the app must guarantee

- **[Brief]** Every decision needs a written reason. A blank or whitespace-only reason is rejected.
- **[Brief]** A decision closes all open reports on the post.
- **[Brief]** Only an admin can suspend an account or read the log.
- **[Brief]** Every action is logged with who, what, when, and the state before and after.
- **[Brief]** The API offers no way to change or delete a log entry.
- **[Brief]** Reports are listed oldest first, with pagination.
- **[Brief]** A decision takes three clicks at most from the queue.
- A decision and its log entry are saved together or not at all.

## 2. What to do

**Scope**
- Finish and test the core before starting an extension.
- Follow the order in [roadmap.md](roadmap.md) and tick steps only once they are checked.

**API code**
- Keep routes thin: validate the input, call a service, return the result. Business rules live in services.
- Validate every body, query and URL parameter on the server.
- Use consistent error responses: `400` invalid input, `401` not signed in, `403` not allowed, `404` not found, `409` already decided.
- Store dates in UTC. Convert to `Africa/Tunis` for days, statistics and quiet hours.
- Add indexes for the queue's filters and sort order.

**Security**
- Check permissions in the API. Hiding a button in Angular is a convenience, not protection.
- Hash passwords, give tokens an expiry, and limit repeated login attempts.
- Stop at startup with a clear message if a required environment variable is missing.

**Interface**
- Show loading, empty and error states on every page.
- Make the queue usable with the keyboard, with labelled fields and readable contrast.
- Tell the moderator how many reports a decision will close.

**Tests**
- Test each business rule through the API, including what must be refused.
- Make tests independent of each other, and pass the current time in where a rule depends on it.

**Git and documentation**
- Make small commits with clear messages.
- Update the README in the same change as the behaviour it describes.
- Note AI use as it happens, rather than reconstructing it at the end.

## 3. What not to do

- **[Brief]** Do not commit `.env`, a password, a token or a key, even a demo one. If it happens, replace the secret; deleting the file leaves it in the Git history.
- **[Brief]** Do not use real names, emails, phone numbers or posts copied from real people.
- **[Brief]** Do not really send notifications.
- Do not add update or delete routes for the log, or edit entries from another part of the code.
- Do not trust a role, user ID or status sent by the browser. Take the identity from the verified token.
- Do not return password hashes, stack traces or internal errors to the client.
- Do not put secrets in Angular code: everything there is visible to the user.
- Do not add features the brief does not ask for (sign-up, real maps, chat, a mobile app).
- Do not add a library for something a few lines can do.
- Do not skip, delete or weaken a failing test to get a green result.
- Do not describe something in the README as working unless it has been run.
- Do not keep code you cannot explain.

## 4. A task is done when

- [ ] It meets its requirement in [CONTEXT.md](CONTEXT.md).
- [ ] It has been run, and lint, tests and build pass.
- [ ] Refused and invalid cases are handled, not only the normal one.
- [ ] No secret or real personal data was added.
- [ ] The README and roadmap are up to date.
- [ ] The candidate can explain how it works and why.
