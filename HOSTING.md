# Hosting on Dokploy

How the console goes online on a server (VPS) with [Dokploy](https://dokploy.com). Nothing is built on the server.

This project is online at <https://test-pfe-bymap-prd-01-en.tache-lik.tn>.

```text
git push to main
  -> GitHub Actions: lint, tests, build
  -> GitHub Actions: build the two Docker images and publish them on ghcr.io
  -> GitHub Actions: call the Dokploy webhook
  -> Dokploy: download the images and restart the app
```

If a test fails, no image is published and the online version does not change.

```text
Browser --HTTPS--> Traefik (Dokploy) --> web (Nginx) --> api --> mongo
```

Only `web` is reachable from the internet. No port is opened on the server.

| File | Role |
|---|---|
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | Checks, images, webhook call |
| [docker-compose.prod.yml](docker-compose.prod.yml) | What runs on the server: ready-made images only |
| [docker-compose.yml](docker-compose.yml) | For your computer: builds from the code |

## Before you start

- A VPS with Dokploy installed, with ports 80 and 443 open. The images are for ordinary Intel/AMD processors, not ARM.
- A domain or subdomain. In its DNS settings, add an **A record** pointing to the IP address of the VPS,
  for example `bymap.example.com`.

## 1. Publish the images

1. Push to `main`. In the **Actions** tab on GitHub, the images are published, and the deploy job says that
   `DOKPLOY_WEBHOOK_URL` is not set. That is expected the first time.
2. New images are private. On your GitHub profile, open **Packages**, then for `bymap-api` and for `bymap-web`:
   **Package settings**, **Change visibility**, **Public**. They contain only the code already public here, and no secret.
   GitHub does not let a public package become private again.

## 2. Create the service in Dokploy

1. Create a project, then add a **Compose** service of type **Docker Compose**.
2. Choose the public Git URL as source, fill this in and save:

   | Field | Value |
   |---|---|
   | Repository URL | `https://github.com/HamaBTW/Test-PFE-ByMap-PRD-01-EN.git` |
   | Branch | `main` |
   | Compose Path | `./docker-compose.prod.yml` |
   | Watch Paths | empty |

3. In the **Environment** tab, add the three values below. Choose new ones, different from those on your computer.
   If there is a **Create .env file** switch, leave it on.

   ```bash
   JWT_SECRET=
   SEED_ADMIN_PASSWORD=
   SEED_MODERATOR_PASSWORD=
   ```

   `JWT_SECRET` needs at least 32 characters (`openssl rand -hex 32` makes one) and each password at least 8.
4. In the **Domains** settings, add your domain: service `web`, container port `80`, HTTPS on with Let's Encrypt.
5. Click **Deploy**, once, to check that everything works by hand.

One optional variable: `MONGO_URI`, for [another MongoDB](README.md#use-your-own-mongodb) (online).

**With Cloudflare for DNS,** set the record to **DNS only** (grey cloud). Visitors then reach Traefik directly and the sign-in limit
counts each of them. With the orange cloud, Traefik sees Cloudflare's addresses instead, so visitors can share one limit. To use it anyway:
make Traefik trust [Cloudflare's addresses](https://www.cloudflare.com/ips/) (`forwardedHeaders.trustedIPs`), set `TRUST_PROXY=3`, and choose the
**Full (strict)** encryption mode in Cloudflare. That variant has not been tested here.

## 3. Connect the webhook

1. In Dokploy, turn on **Autodeploy** for the service, then copy the webhook URL from the **Deployments** tab.
2. In the GitHub repository: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**.
   Name: `DOKPLOY_WEBHOOK_URL`. Value: the URL.
3. In the **Actions** tab, open the latest run on `main` and choose **Re-run all jobs**. The last job should show
   `Compose deployed successfully`, and a new deployment appears in Dokploy.

- **Keep this URL secret:** anyone who has it can trigger a deployment. It must never be in a file of the repository.
- **Do not also add it under Settings, Webhooks in GitHub.** GitHub would call it at once on each push, before the images are ready.

## 4. Check

- `https://YOUR_DOMAIN/api/health` shows `{"status":"ok"}`.
- `https://YOUR_DOMAIN` opens the sign-in page, and the [demo accounts](README.md#demo-accounts) work.
- The `seed` container stops after loading the demo data. That is normal.

From now on, each push to `main` goes online by itself. The data is kept in the `mongo-data` volume.

## Go back to an earlier version

Each image is also published under its commit number. In `docker-compose.prod.yml`, replace `latest` with the full
commit number for the three `ghcr.io` images, then push. A `git revert` of the faulty commit works too.

## If something goes wrong

| What you see | Likely cause |
|---|---|
| Dokploy: `denied` or `unauthorized` for `ghcr.io` | The packages are still private (step 1) |
| Dokploy: `no matching manifest` | The server has an ARM processor |
| Dokploy: `Set it in the Environment tab` | A variable is missing |
| Workflow: `Dokploy answered 301` | The branch in Dokploy is not `main`, or Watch Paths is not empty |
| Workflow: `Dokploy answered 400` | Autodeploy is off |
| Workflow: `Dokploy answered 404` | The webhook URL is wrong or was regenerated |
| Workflow: `Failed to connect` | GitHub cannot reach Dokploy's address: check the server's firewall |
| `mongo` stops at once, with a message about AVX | The processor is too old for MongoDB 8. Use an online MongoDB through `MONGO_URI` |
| 404 from Traefik | The domain is not on service `web`, port 80, or was added without deploying again |
| Certificate warning | DNS does not point to the VPS yet, or ports 80 and 443 are closed |
| 502 | The API is still starting, or stopped: read the logs of `api` |
| Sign-in refused after changing a password variable | The seed keeps existing accounts. Load the data again, as below |

To replace **all data** with fresh demo data and the current passwords, open a terminal on the VPS, in the folder that holds
the deployed `docker-compose.prod.yml`, and run this with the project name shown by `docker compose ls`:

```bash
docker compose -p PROJECT_NAME -f docker-compose.prod.yml run --rm seed node dist/seed/run.js --reset
```

## Keep in mind

- This is a public demo with invented data. Never put real personal data in it.
- Anyone who has the passwords can make decisions. Send them to ByMap privately, never in the repository.
- The included MongoDB has no password, but only the app's own containers can reach it.
- There are no automatic backups.

## What was tested

On a computer, with a local image registry and a local Traefik: publishing the images, deploying with the command Dokploy uses,
deploying a new version with the data kept, and the sign-in limit per visitor. The webhook step was run against a small stand-in
that answers like Dokploy, including its refusals. The Dokploy steps follow
[its documentation](https://docs.dokploy.com/docs/core/docker-compose); button names may differ between versions.
