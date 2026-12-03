# Cloudflare Workers

This app uses the OpenNext Cloudflare adapter to run the existing Next.js app on
Workers. Run `npm run preview` to build and test in the Workers runtime, or
`npm run deploy` to deploy after configuring the account.

## Local preview

Copy `.dev.vars.example` to `.dev.vars`. Keep `.dev.vars` private; Wrangler
ignores it. Local app secrets can be loaded from `.env.local`.

## Worker settings

Configure these values in the Worker environment before deploying:

- Secrets: `DATABASE_URL`, `AUTH_SECRET`, `AI_API_KEY`,
  `CLERK_SECRET_KEY`
- Variables: `AI_PROVIDER`, `AI_MODEL`, `PLATFORM_DOMAIN`,
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`,
  `NEXT_PUBLIC_CLERK_SIGN_UP_URL`

Set `NEXT_PUBLIC_*` values for the Cloudflare build as well as the deployed
Worker, since Next.js reads them during compilation. Follow `.env.example` for
the expected values and formats. Do not commit credentials.

The database URL must point to a PostgreSQL database reachable from Workers.
Prisma uses its PostgreSQL driver adapter to avoid shipping a native query
engine. This configuration does not declare a Hyperdrive binding; if your
database depends on Hyperdrive, the app needs binding-based connection setup
before deployment.
