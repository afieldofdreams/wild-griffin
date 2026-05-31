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

## Notes

- Source of truth: the `wild-griffin-landing-page.html` attachment on the
  "Wild Griffin" node in Fibery. This file is that page, committed verbatim.
- The supporter counter uses `window.storage` (the artifact runtime). Outside
  that runtime it falls back to a local seed, so the page still renders.
- The sign-up form is a front-end stub — wire the `submit` handler in the
  inline `<script>` to a real list/CRM endpoint before going live.
