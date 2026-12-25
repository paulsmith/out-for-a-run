# Out for a Run

An arcade race on Chicago’s Bloomingdale Trail. Dodge the strollers, hop the geese, beat the clock.

https://bloomingdaletrail.run

Everything in `public/` is a plain static site: no build step, no dependencies, no outside requests of its own. Scores and settings stay in the player's browser. (Cloudflare adds a small script that counts visits. The numbers, and the switch to turn it off, are under Web Analytics in its dashboard.)

- Run it here: `python3 -m http.server -d public 8000`
- Put it online: push to `main`. Cloudflare builds it and has it live within about a minute, as described in `wrangler.jsonc`. By hand: `npx wrangler deploy`.
- Error reports: `public/js/oops.js` sends them to `/oops`, and `src/worker.js` passes them on to Sentry. Open the site with `?oops=test` on the end to send one on purpose. They never say who was playing.
- Change the address: the Domains tab of the Worker in Cloudflare (or `routes` in `wrangler.jsonc`), plus the `canonical` and `og:` lines at the top of `public/index.html`.

Fonts, voices and the fine print are in `public/credits.txt`.
