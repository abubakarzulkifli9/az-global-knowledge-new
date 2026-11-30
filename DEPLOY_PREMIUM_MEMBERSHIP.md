# AZ GLOBAL KNOWLEDGE — Premium membership implementation

This package adds the first membership foundation to the existing static website.

## What is included

- Public membership/pricing page (proposed price: ₦2,000/month; not a live offer yet)
- Free account registration and login
- HttpOnly, Secure session cookie; password hashing with PBKDF2-SHA-256
- Member dashboard and logout
- Four premium section shells: Academy, AI Learning, Digital Library and Examination Centre
- Cloudflare Worker API and D1 schema for users, sessions and subscriptions
- Server-side premium entitlement check
- Admin-only manual one-month membership activation endpoint
- Existing public article pages and existing site assets copied into `public/`

## Important limitations before launch

1. **Payments are not connected.** The displayed ₦2,000 is a proposed price only. Do not request or accept payments based on this starter package. Add and test an official checkout provider and verified payment webhooks before selling subscriptions.
2. **Premium learning content is not yet populated.** The pages are protected section shells. The entitlement API confirms access, but the actual books, course files, AI quotas and exam questions still need to be added behind authenticated server endpoints. Do not upload paid content as public static files.
3. **Administrator role:** set `ADMIN_EMAIL` as a Worker secret before creating the administrator account. Register with that exact email; the Worker assigns the admin role at registration.
4. Add production protections before public launch: rate limiting/bot protection for registration and login, email verification and password reset, security review, privacy/terms/refund policies, and payment webhook signature verification.
5. The manual grant endpoint is for an administrator to activate a complimentary membership or one for which payment has been independently verified. It must not be exposed as a public payment mechanism.

## Deploy to the existing Worker

The Worker name is set to `azglobalknowledge` to preserve the existing `azglobalknowledge.<account-subdomain>.workers.dev` hostname, provided that is the current Worker name in your Cloudflare account.

### 1. Install dependencies

Open Command Prompt in the extracted project folder and run:

```bash
npm install
npx wrangler login
```

### 2. Create the D1 database

```bash
npx wrangler d1 create az-global-knowledge-members
```

Cloudflare prints a database ID. Open `wrangler.toml` and replace:

```toml
database_id = "REPLACE_WITH_YOUR_D1_DATABASE_ID"
```

with the actual ID. Do not share the ID or any secret publicly.

### 3. Apply the database migration

```bash
npx wrangler d1 migrations apply az-global-knowledge-members --remote
```

### 4. Set the administrator email secret

Choose the email address that will be used for the site administrator account:

```bash
npx wrangler secret put ADMIN_EMAIL
```

When prompted, enter that email. Register a site account with the same email after deployment. For payments and financial account ownership, use an appropriately authorised adult/business account.

### 5. Deploy

```bash
npx wrangler deploy
```

### 6. Test before announcing membership

- Open `/register.html` and create a normal free test account.
- Confirm it redirects to `/dashboard.html` and shows Free membership.
- Open each premium page while logged out: it should ask for login.
- Log in as a free member: premium pages should say active Premium membership is required.
- Create the admin account using the configured `ADMIN_EMAIL` and verify the admin role in the dashboard.
- Use the admin-only endpoint only for test activation after checking the account and email. Do not share admin credentials.

## Admin-only test activation

After signing in as the administrator, the endpoint accepts:

```http
POST /api/admin/grant-month
Content-Type: application/json

{"email":"member@example.com"}
```

It activates one month for the specified account. Use only for controlled testing, approved complimentary access, or after independently confirming a payment. This endpoint does not collect money or verify a payment transaction.

## API routes

- `POST /api/register`
- `POST /api/login`
- `POST /api/logout`
- `GET /api/me`
- `GET /api/premium/access?area=academy|ai-learning|digital-library|examination-centre`
- `POST /api/admin/grant-month` (administrator only)
