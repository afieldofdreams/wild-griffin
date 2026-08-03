# web — Wild Griffin landing page

`index.html` is the public landing page for Wild Griffin — a member-owned
nature co-operative for keeping Britain's green spaces in the public record.

It is a single, self-contained static file: all CSS and JS are inline, fonts
load from Google Fonts, and there is no build step. Open it directly or serve
the folder with any static host.

```bash
# preview locally
python3 -m http.server --directory packages/web 8080
# then visit http://localhost:8080
```

## Deploy (flight-deck / Coolify)

Served as a static site via the `Dockerfile` here (`nginx:alpine`), following
the Crox flight-deck deploy playbook. Target domain: **wildgriffin.com**.

Because `wildgriffin.com` is a *new* Cloudflare zone (not `*.crox.io`), it
needs a one-time zone onboarding that the standard playbook skips:

1. **Cloudflare zone** — add `wildgriffin.com` as a new site in Cloudflare.
2. **Nameservers** — at GoDaddy (registrar), point the domain's nameservers at
   the two Cloudflare provides. Registration stays at GoDaddy; only DNS moves.
3. **DNS records** — `A @` and `A www` → the flight-deck droplet reserved IP
   (`188.166.137.121`), both proxied. SSL mode: Full (strict).
4. **Origin cert** — issue a Cloudflare Origin Certificate for `wildgriffin.com`
   (the existing Traefik default cert only covers `*.crox.io`), or let Coolify
   issue Let's Encrypt for the host.
5. **Coolify resource** — New Resource → this repo, branch as deployed →
   Build Pack: **Dockerfile** (must set manually) → Base Directory:
   `/packages/web` → Port: **80** → Domain: `https://wildgriffin.com` →
   enable **Auto Deploy**.

Verify: `wildgriffin.com` returns 200 with a `cf-ray` header; a push to the
deployed branch triggers a Coolify redeploy.

## Notes

- Source of truth: the `wild-griffin-landing-page.html` attachment on the
  "Wild Griffin" node in Fibery. `index.html` is that page, committed verbatim.
- The supporter counter uses `window.storage` (the artifact runtime). Outside
  that runtime it falls back to a local seed, so the page still renders — the
  live count is cosmetic until wired to a real store.
- **The sign-up form saves nothing yet.** The `submit` handler in the inline
  `<script>` is a front-end stub. Wire it to a real list/CRM endpoint (e.g. a
  small backend that pushes into Resend) before this page is genuinely live —
  otherwise every signup is lost.
