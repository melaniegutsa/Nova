# Nova

A calm daily logic puzzle by WayMade. Place one mark in every row, column and colour area, and no two marks may touch, not even at a corner.

Play it at https://melaniegutsa.github.io/Nova/ and use Share, then Add to Home Screen, to keep it like an app. It works offline after the first visit.

- `index.html` is the whole game.
- `sw.js` saves the game on the device for offline play. Change `VERSION` in it whenever `index.html` changes.
- `manifest.webmanifest` and `icons/` give it its home screen name and icon.
- `worker/` is the small Cloudflare server for the leaderboard and save codes. It only answers `/api/*` and `/admin`. `migrations/` sets up its database.

## Leaderboard and save codes

Players don't sign in. Each player gets a made-up space name (with a fact about the place it's named after) or types their own, and a save code like `ORION-LUNA-7K3P` that brings their name and progress back on any device. Nothing personal is stored: a random id, a hashed save code, the game name, points and the game's saved progress. Players can turn the leaderboard off or delete their info in Settings.

Typed names go through `worker/filter.js`. To see them and remove any that aren't OK, open `/admin` on the Nova site and enter the admin key.

### Setting it up on Cloudflare (once)

1. `npx wrangler d1 create nova-players` and paste the `database_id` it prints into `wrangler.jsonc`.
2. `npx wrangler d1 migrations apply nova-players --remote`
3. `npx wrangler secret put ADMIN_KEY` and type a long password only you know (it opens `/admin`).
4. Optional: `npx wrangler secret put CODE_PEPPER` with another long random value, before anyone plays. Don't change it later, or saved codes stop working.
5. `npx wrangler deploy`

Free plan limits (100,000 requests a day, 5 GB of database) are far more than Nova needs.

Tests: `node --test test/*.test.mjs`. On GitHub Pages there is no server, so the leaderboard says it isn't on that address yet and the game works as before.

## Copyright

WayMade | Nova. © 2026 WayMade. All rights reserved. Nova is not open source. You may play it, but you may not copy, change, share or reuse any part of it without written permission from WayMade. See [LICENSE](LICENSE).
