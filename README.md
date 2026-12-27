# Out for a Run

An arcade race on Chicago’s Bloomingdale Trail. Dodge the strollers, hop the geese, beat the clock.

https://bloomingdaletrail.run

The site is the folder `public/`: static files, no server, no outside requests of its own. Scores and settings stay in the player's browser. (Cloudflare adds a small script that counts visits. The numbers, and the switch to turn it off, are under Web Analytics in its dashboard.)

- Change it: the page, the scripts and the sprite sheets are in `source/`, as people read them. `python3 tools/build.py` squeezes them into `public/`: one minified script, and sheets in a packed format of our own that is less than half the size of PNG (`tools/px/px.c`). Commit both folders.
- How it feels in the hands: `source/js/feel.js` has every number, each with a switch, and says which ones are in the game. The rest are being tried out.
- Run it here: `python3 -m http.server -d public 8000`
- Put it online: push to `main`. Cloudflare builds it and has it live within about a minute, as described in `wrangler.jsonc`. By hand: `npx wrangler deploy`.
- Error reports: `source/js/oops.js` sends them to `/oops`, and `src/worker.js` passes them on to Sentry. Open the site with `?oops=test` on the end to send one on purpose. They never say who was playing.
- Change the address: the Domains tab of the Worker in Cloudflare (or `routes` in `wrangler.jsonc`), plus the `canonical` and `og:` lines at the top of `source/index.html`, then a build.

Fonts, voices and the fine print are in `public/credits.txt`.
