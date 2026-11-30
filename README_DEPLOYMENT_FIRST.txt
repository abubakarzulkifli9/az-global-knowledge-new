# AZ GLOBAL KNOWLEDGE — extracted project

This archive contains the extracted website files. The static website files are in `public/`.
The Worker configuration is in `wrangler.toml`, and the D1 schema migration is in `migrations/`.

## Important before deployment

1. Create a Cloudflare D1 database named `az-global-knowledge-members`.
2. Copy its actual database ID into `wrangler.toml`, replacing `REPLACE_WITH_YOUR_D1_DATABASE_ID`.
3. Apply the migration: `npx wrangler d1 migrations apply az-global-knowledge-members --remote`.
4. Configure the `ADMIN_EMAIL` Worker secret before creating the administrator account.
5. Deploy using `npx wrangler deploy`, or let the connected Cloudflare Git build run the configured deploy command.

The proposed ₦2,000/month price is not a live payment offer. Payment processing is not connected.
Premium pages are starter shells; paid content, payment verification, email verification, password reset,
rate limiting and a production security review remain outstanding. Do not accept subscriptions yet.
