# Out for a Run

An arcade race on Chicago’s Bloomingdale Trail. Dodge the strollers, hop the geese, beat the clock.

https://outforarun.recursiveascent.com

Everything in `public/` is a plain static site: no build step, no dependencies, no outside requests. Scores and settings stay in the player's browser.

- Run it here: `python3 -m http.server -d public 8000`
- Put it online: push to `main`. Cloudflare is connected to this repository and serves `public/` as described in `wrangler.jsonc`.
- Change the address: the Domains tab of the Worker in Cloudflare (or `routes` in `wrangler.jsonc`), plus the `canonical` and `og:` lines at the top of `public/index.html`.

Fonts, voices and the fine print are in `public/credits.txt`.
