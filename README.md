# ORG DYNASTY

Esports org fantasy game: solo against seven computer orgs, or online leagues of 2 to 8 managers joined by code. Coins are demo only: never bought, never cashed out. All pros, orgs and maps are fictional.

- `public/engine.js`: the rules (market, scoring, economy, anti-cheat), shared by browser and server
- `public/index.html`: the game page
- `api/league.js`: the league server; `_rules.js` validates every move, `_store.js` keeps leagues in Postgres

Online leagues need a Postgres database in `DATABASE_URL`. The table is created on first use.

## Test locally

Start Postgres, then run `DATABASE_URL=postgres://... node tests/dev-server.js` and, in a second terminal, `node tests/api.js`.
