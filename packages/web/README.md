# web — Wild Griffin landing page

The public landing page for Wild Griffin — a member-owned nature co-operative
for keeping Britain's green spaces in the public record — plus a small service
that captures founding-member signups.

- `index.html` — the page (single file, inline CSS/JS)
- `server.js` — Node HTTP service: serves the page and the signup API
- `schema.sql` — the `signups` table (applied automatically on start)
- `Dockerfile` — builds the Node service for Coolify

## Endpoints

| Method | Path              | Purpose                                          |
| ------ | ----------------- | ------------------------------------------------ |
| GET    | `/`               | the landing page                                 |
| GET    | `/api/supporters` | `{ count }` — real number of signups             |
| POST   | `/api/signup`     | store `{name,email,role,region}`, return `{count}` |
| GET    | `/healthz`        | liveness + DB check                              |

The supporter counter on the page shows the **real** signup count. If it's
zero (or the API is unreachable) the counter is hidden rather than showing a
number we can't stand behind. There is no hardcoded seed.

Signups are idempotent on email (case-insensitive): submitting the same
address again updates the row instead of inflating the count.

## Run locally

```bash
# from repo root: start Postgres (port 5434)
docker compose up -d postgres
npm install

# then serve the page + API
cd packages/web
DATABASE_URL="postgres://griffin:griffin@localhost:5434/wild_griffin" PORT=8099 npm start
# visit http://localhost:8099
```

## Environment

| Var                  | Required | Default | Notes                                             |
| -------------------- | -------- | ------- | ------------------------------------------------- |
| `DATABASE_URL`       | yes      | —       | Postgres connection string                        |
| `PORT`               | no       | `80`    | listen port                                       |
| `DATABASE_SSL`       | no       | `false` | set `true` for a managed Postgres that needs TLS  |
| `SUPPORTER_BASELINE` | no       | `0`     | number added to the real count for display. Keep 0 unless you deliberately want a non-zero floor — it's an explicit, auditable choice, not hidden padding. |

## Deploy (flight-deck / Coolify)

Target domain: **wildgriffin.com**. DNS/zone already set (apex + www proxied to
the flight-deck droplet, Full strict SSL).

1. **Postgres** — Coolify → the Flight Deck project → New Resource → Postgres.
   Note its internal connection string. Enable Backups → S3 → `B2-flight-deck-backups`.
2. **App** — New Resource → repo `afieldofdreams/wild-griffin`, branch `main` →
   Build Pack **Dockerfile** → Base Directory `/packages/web` → Port **80** →
   Domain `https://wildgriffin.com` → enable **Auto Deploy**.
3. **Env** — set `DATABASE_URL` on the app resource to the Postgres from step 1
   (use Coolify's internal service hostname, not localhost).
4. Deploy. `schema.sql` runs automatically on first boot.

Verify: `wildgriffin.com` returns 200 with a `cf-ray` header; submitting the
form increments the count and lands a row in `signups`.

## Notes

- Source of truth for the page copy: the `wild-griffin-landing-page.html`
  attachment on the "Wild Griffin" node in Fibery.
- Exporting signups: they're plain rows in the `signups` table — query or
  `COPY ... TO` as needed. A future step could push them into Resend for
  broadcasts; the DB stays the durable record of truth either way.
