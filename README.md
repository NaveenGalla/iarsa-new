# IARSA website

The Indian Amateur Roller Skating Academy website is a Next.js static export. Cloudflare Workers serves the exported site, and Cloudflare D1 backs the optional shared skating arcade leaderboard and saved progress.

## Development

Use Node.js 22.19 or newer.

```sh
npm ci
npm run dev
npm run verify
```

Open [the local site](http://localhost:3000). The arcade saves scores in the browser during ordinary Next.js development. `npm run verify` checks architecture and lint, then builds and type-checks the production export.

## Cloudflare preview

```sh
NEXT_PUBLIC_SITE_URL=https://iarsa.example NEXT_PUBLIC_ARCADE_LEADERBOARD=1 npm run build
npx wrangler d1 migrations apply ARCADE_DB --local
npx wrangler dev
```

Wrangler serves the export and the arcade API, with a local D1 database.

## Cloudflare production

Create a D1 database named `iarsa-arcade` in the Cloudflare account hosting the `iarsa` Worker. In the GitHub `production` environment, set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID` and `NEXT_PUBLIC_SITE_URL` as variables. Use the Worker’s public HTTPS origin for the URL. Set `CLOUDFLARE_API_TOKEN` as a secret with access to deploy the Worker and apply D1 migrations.

Run **Verify and deploy to Cloudflare** from `main` in GitHub Actions. It verifies the static export, applies D1 migrations, and deploys the Worker and assets. Pull requests and pushes to `main` run verification automatically.

## Arcade moderation

Open `/games/moderate` on the Cloudflare site to hide a player's name or take them off the boards. It stays switched off until the Worker has a key of at least 20 characters. Set one with `npx wrangler secret put ARCADE_ADMIN_KEY`, and keep it in a password manager. For a local preview, put `ARCADE_ADMIN_KEY=...` in `.dev.vars`, which Git ignores.

See [the architecture guide](docs/ARCHITECTURE.md) for site structure, SEO and leaderboard behavior.
