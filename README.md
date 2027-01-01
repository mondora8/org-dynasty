# ORG DYNASTY

Esports org fantasy game: solo against seven bot managers, or online leagues of 1 to 8 managers joined by code, with bots in the empty places. Coins are demo only: never bought, never cashed out. All pros, orgs and maps are fictional.

- `public/engine.js`: the rules (market, scoring, economy, anti-cheat), shared by browser and server
- Bots (`BOTS`, `LEVELS` in the engine): rule-based, no AI service needed. Skill changes only how well they decide; coins, market and checks are the same for everyone.
- `public/index.html`: the game page
- `api/league.js`: the league server; `_rules.js` validates every move, `_store.js` keeps leagues in Postgres

Online leagues need a Postgres database in `DATABASE_URL`. The table is created on first use.

## Test locally

Start Postgres, then run `DATABASE_URL=postgres://... node tests/dev-server.js` and, in a second terminal, `node tests/api.js`.
