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
  `CLERK_SECRET_KEY`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`,
  `QSTASH_NEXT_SIGNING_KEY`, `CLOUDFLARE_ANALYTICS_API_TOKEN`
- Variables: `AI_PROVIDER`, `AI_MODEL`, `PLATFORM_DOMAIN`,
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`,
  `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `QSTASH_INVENTORY_SYNC_URL`,
  `CLOUDFLARE_ACCOUNT_ID`

Set `NEXT_PUBLIC_*` values for the Cloudflare build as well as the deployed
Worker, since Next.js reads them during compilation. Follow `.env.example` for
the expected values and formats. Do not commit credentials.

Store generation and SEO optimization both use `AI_PROVIDER` (`gemini` or
`openai`), `AI_MODEL`, and the matching provider's `AI_API_KEY`. Keep these
settings consistent in local development and the deployed Worker.

The database URL must point to a PostgreSQL database reachable from Workers.
Prisma uses its PostgreSQL driver adapter to avoid shipping a native query
engine. This configuration does not declare a Hyperdrive binding; if your
database depends on Hyperdrive, the app needs binding-based connection setup
before deployment.

## QStash inventory-sync webhook

The signed QStash consumer is `POST /api/workers/inventory-sync`. It expects a
JSON body containing an `orderId`, verifies the raw request body and exact
destination URL against QStash's current/next signing keys, then invokes the
existing idempotent inventory-sync service. Configure
`QSTASH_INVENTORY_SYNC_URL` to the exact public endpoint URL used as the QStash
destination. QStash retries failed jobs when the endpoint returns a server
error.

Set `QSTASH_TOKEN` and both signing keys from the QStash console before
publishing or receiving production jobs. The app does not yet publish jobs from
an order/payment event; add that producer when checkout or an order webhook is
implemented.

## Booster performance telemetry

The Booster dashboard records sampled Core Web Vitals in the
`storepulse_performance` Workers Analytics Engine dataset. Wrangler creates the
dataset on the first write using the `BOOSTER_ANALYTICS` binding. Reports are
sampled at 10% in the browser and do not contain raw URLs, customer identifiers,
or product data. Catalog stock and prices are not cached.

To load the last 7 days of metrics in `/dashboard/booster`, set
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_ANALYTICS_API_TOKEN`. Create the API
token with Account Analytics: Read permission. Keep the token secret and set
it as a Worker secret. Run `npm run cf-typegen` after changing Worker bindings.
The dashboard displays estimated 75th-percentile values and sample counts; it
is not a load test or a guarantee of capacity for a particular traffic volume.
