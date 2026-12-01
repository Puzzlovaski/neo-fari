# Neo Fari

A personal, self-hosted fork of [Fari](https://fari.app) — the free and open-source virtual tabletop — for private games with friends.

This fork strips out the public-product chrome (sponsor widgets, changelog, cookie consent, marketing footer) that doesn't matter for a small private group, and runs on its own Liveblocks project instead of the upstream one.

Licensed under [AGPL-3.0](./LICENSE), same as upstream. All credit for the original app goes to the [Fari](https://github.com/farirpgs/fari-app) project and its contributors.

## Development

### Prerequisites

Node `^16.2.0` (to match the `engines` field in `package.json`).

### Installation

```sh
npm install
```

Copy `.env.example` to `.env` and fill in your own Liveblocks public key (see [liveblocks.io](https://liveblocks.io)):

```sh
cp .env.example .env
```

### Running the application

```sh
npm run start
```

Starts the app with Vite on http://localhost:1234, with hot reload on save.

### Other useful commands

```sh
npm run build          # Production build
npm run test:run        # Run tests once
npm run lint            # ESLint
npm run tsc             # Type check
npm run validate        # tsc + lint + test:run
```

## Deployment

This repo includes a `netlify.toml` and deploys to Netlify the same way upstream does — connect the repo and set `VITE_LIVEBLOCKS_PUBLIC_KEY` in the site's environment variables.
