# IARSA website architecture

IARSA uses the provider boundary, architecture check and SEO conventions from the [Nexara repo framework](https://github.com/nexara-groups/nexara-repo-framework/tree/1a71fda46dafa18f815d33c23f3c68b932260350). Next.js renders public pages at build time. Cloudflare serves the static export directly and runs the Worker for arcade requests.

## Project layout

| Location | Responsibility |
| --- | --- |
| `src/app` | App Router pages and the arcade UI |
| `src/components` | Shared site components, sections and animations |
| `src/data` | Academy contacts, classes, coaches, FAQs and results |
| `src/shared/seo.ts` | Route metadata and the public sitemap list |
| `src/shared/site-url.ts` | Canonical origin and deployment base path |
| `src/modules/arcade/domain` | Scores, recovery codes, input validation and the repository contracts |
| `src/modules/arcade/client.ts` | Browser adapter for the same-origin Worker API |
| `src/modules/arcade/services.ts` | Worker entry point that validates requests and wires the repository |
| `src/modules/arcade/infrastructure` | Cloudflare D1 implementation and parameterized SQL |
| `migrations` | Versioned D1 schema |
| `wrangler.toml` | Worker, asset routing and D1 binding |

The contact form prepares a WhatsApp message for the visitor to send. Update academy contact details in `src/data/site.ts`.

## Arcade players and shared leaderboard

The arcade writes to browser storage first and works without the API. With `NEXT_PUBLIC_ARCADE_LEADERBOARD=1`, it also keeps a copy in D1 so players can move between devices without an account.

- **Identity.** After the first run the browser creates a random recovery code. The code is the only credential: it travels in the `Authorization` header and D1 stores only its SHA-256 hash. A separate public id appears with shared scores. Names are labels and need not be unique.
- **Saving.** `PUT /api/arcade/player` sends the name, progress and best runs together. Each save names the revision it builds on. If another device saved first, the API answers 409 with the newer copy, and the browser merges the two (`src/app/games/merge.ts`) and tries again. The Worker checks the size and shape of a save but leaves the game rules to the browser.
- **Restoring.** `GET /api/arcade/player` returns the player for a code. A device that already has progress either adds it to that player or leaves it saved under its own code. `DELETE` removes a player and their scores.
- **Boards.** `GET /api/arcade/leaderboard` accepts `game`, `difficulty` and `period` (`all` or `month`) and returns the top 40 players with their best run per game. D1 keeps one best run per player, game, difficulty and month. Months follow Indian time.
- **Rate limits.** `wrangler.toml` limits all requests, recovery code attempts and new players per network, and saves per player. The limits curb abuse; the 100 random bits in a code are what make guessing impractical. The browser keeps unsaved progress and retries after a minute.

- **Score limits.** The Worker works out medals itself and leaves out runs the games could not produce, using `SCORE_LIMITS` in the arcade domain. A new mode, song, twist or level needs an entry there before its scores can be shared. `tests/arcade-limits.test.mjs` checks the limits against the songs and levels.
- **Moderation.** `/api/arcade/moderation` lists players and sets each one to shown, nameless or hidden. It needs the `ARCADE_ADMIN_KEY` secret and is off without it. The page at `/games/moderate` is not linked or indexed.

Scores are reported by the browser, so a believable fake can still get through. The boards suit friendly play and not prizes. Scores in the older `arcade_scores` table have no player and are not ranked.

Add module storage operations behind a domain contract and keep SQL in infrastructure. The architecture check rejects domain dependencies on other layers and direct infrastructure imports outside the module’s composition entry point.

## Public routes

Use Next.js links for navigation between pages. For a new public page, add the path, title and description to `src/shared/seo.ts` and export its metadata using `pageMetadata(path)`. The same registry produces the sitemap. The Worker serves `/robots.txt` and `/sitemap.xml` at the Cloudflare origin.

Use `NEXT_PUBLIC_SITE_URL` to set the public origin at build time. With the variable unset, the export uses the existing GitHub Pages URL and its `/iarsa-new` path. Cloudflare deployment builds use the configured origin at the root path.
