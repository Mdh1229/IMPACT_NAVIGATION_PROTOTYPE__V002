## Cursor Cloud specific instructions

### Project Overview

This is a **Campaign Optimization Analyzer** — a Next.js 14 full-stack application for digital marketing campaign performance analysis. The app lives at `campaign_optimizer/app/`.

### Services

| Service | How to run | Port |
|---------|-----------|------|
| Next.js dev server | `yarn dev` (from `campaign_optimizer/app/`) | 3000 |
| PostgreSQL (hosted) | Always available via `DATABASE_URL` in `.env` | N/A |

### Development commands

All commands run from `campaign_optimizer/app/`:

- **Dev server**: `unset NODE_ENV && yarn dev` — must unset `NODE_ENV` if the environment has a non-standard value; Next.js will warn and may fail otherwise.
- **Build**: `yarn build`
- **Lint**: `ESLINT_USE_FLAT_CONFIG=false npx eslint --ext .ts,.tsx,.js,.jsx app/ components/ lib/ hooks/` — `yarn lint` (`next lint`) does not work because the repo uses ESLint 9.x with Next.js 14, which is incompatible. Run ESLint directly with the legacy flag.
- **Prisma generate**: `npx prisma generate` — required after `yarn install` to generate the Prisma client.

### Known gotchas

- **Prisma output path**: The Prisma schema sets the client output to `/home/ubuntu/campaign_optimizer/app/node_modules/.prisma/client`. A symlink from `/home/ubuntu/campaign_optimizer/app` → `/workspace/campaign_optimizer/app` is needed for this to resolve correctly in the workspace.
- **Database schema**: The hosted PostgreSQL database may contain tables from a different project. `prisma db push` will fail because it tries to drop tables with materialized view dependencies. Create application tables via raw SQL if needed.
- **ESLint config**: The repo has no committed `.eslintrc.json`. An `.eslintrc.json` with `{"extends": "next/core-web-vitals"}` is needed for the direct ESLint command to work.
- **No lockfile**: The repo has no committed `yarn.lock`. `yarn install` will generate one locally.
