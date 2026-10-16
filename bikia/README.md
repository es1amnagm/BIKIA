# BIKIA
B2B Marketplace for Industrial Surplus Materials

## Run it locally (authentication works out of the box)

```bash
npm install
npm run dev          # http://localhost:3000
```

`npm run dev` does three things so you do not have to configure anything by hand:

1. creates `.env.development.local` if it is missing, with a freshly generated `AUTH_SESSION_SECRET` and the URLs of the local dev backend (an existing file is never overwritten);
2. starts the **development-only** auth backend on `127.0.0.1:4100` (`scripts/dev-auth-backend.mjs`: in-memory users, scrypt-hashed passwords, hashed single-use reset tokens, no real e-mail);
3. starts `next dev`.

Demo account: `demo@example.com` / `Demo-Login-2026!`. Register, guest, forgot-password and reset all work too. Because there is no mail provider locally, the "e-mail" is printed in the terminal as `[dev-mail] to=... link=...`; open that link to reset.

`.env.development.local` is loaded by `next dev` only, never by `next build` / `next start`, and the dev backend and `npm run dev` refuse to run with `NODE_ENV=production`, so none of this can reach production.

Other scripts: `npm run dev:next` (Next only), `npm run dev:auth` (dev backend only), `npm run setup:env` (just create the env file), `npm run typecheck`, `npm run build`, `npm start`.

### Environment variables

| Variable | Needed for | Notes |
| --- | --- | --- |
| `AUTH_SESSION_SECRET` | everything that signs in (login, guest, register) | >= 32 random chars, server-only. `openssl rand -hex 32` |
| `AUTH_BACKEND_URL` | login | `POST {email,password}` -> `200 {"subject"}` or `401` |
| `AUTH_REGISTER_URL` | create account | contract in `.env.example` |
| `AUTH_PASSWORD_RESET_REQUEST_URL` | forgot password | contract in `.env.example` |
| `AUTH_PASSWORD_RESET_CONFIRM_URL` | reset password | contract in `.env.example` |
| `AUTH_APP_URL` | reset links | public base URL; required in production |
| `AUTH_DEV_MOCK`, `AUTH_DEV_MOCK_EMAIL`, `AUTH_DEV_MOCK_PASSWORD` | optional dev-only login without a backend | ignored when `NODE_ENV=production`; login only (no register/reset) |

Server variables are never exposed to the browser (only `NEXT_PUBLIC_*` variables are).

### What you see when something is missing
- **Development:** the form shows exactly what is missing, e.g. `Setup needed: AUTH_SESSION_SECRET is missing...` or `Account creation isn't set up: AUTH_REGISTER_URL is missing...`, or `...can't reach the auth backend. Start it with "npm run dev"`.
- **Production:** visitors see a generic "temporarily unavailable" message and the server log names the cause (`[auth] AUTH_SESSION_SECRET is missing...`), so no configuration detail leaks.

### Production
Set the variables above in your host's environment (not in a file you commit), pointing at your real user backend and a real mail provider, then `npm run build && npm start`.

## Sign-in, guest access, account creation and password reset

| Screen | Route | Notes |
| --- | --- | --- |
| Sign in | `/` | Includes **Continue as Guest**, Create Account and Forgot password links |
| Create account | `/register` | `POST /api/auth/register` |
| Forgot password | `/forgot-password` | `POST /api/auth/forgot-password` |
| Reset password | `/reset-password?token=…` | `POST /api/auth/reset-password` |

### Guest access
`POST /api/auth/guest` issues a signed, session-only cookie with `role: "guest"`. Guests can open `/dashboard` and see public content; account tiles show an "Account required" prompt. The real protection is server-side: any API route or server action that touches account data must start with

```ts
const auth = await requireUser();          // lib/auth/guard.ts
if (!auth.ok) return auth.response;        // 401 anonymous, 403 guest
```

Cookies issued before roles existed have no role and are treated as normal users, so existing sessions keep working.

### Backend contract
The app owns no user table or mail service. Like sign-in (`AUTH_BACKEND_URL`), account operations are forwarded to your backend; if an endpoint is not configured the feature answers **501 "not available"** and never pretends to succeed. See `.env.example` for the variables and exact status codes. The backend must:

- hash passwords (scrypt/argon2/bcrypt) and compare e-mail addresses case-insensitively;
- create reset tokens from a CSPRNG (>= 32 bytes), store only a hash, make them single-use and short-lived (e.g. 60 min), and invalidate outstanding tokens when a password changes;
- send the e-mail itself (SMTP / SES / Resend / …) containing `resetUrlBase + "?token=" + token`;
- answer the reset request identically whether or not the address exists.

`scripts/dev-auth-backend.mjs` is a **dev-only reference implementation** of this contract (in-memory users, real hashing, hashed single-use tokens). It has no mail provider: it prints the "e-mail" to its console. `npm run dev` starts it for you and wires the four URLs to `http://127.0.0.1:4100/{login,register,password-reset/request,password-reset/confirm}`.

### Abuse protection
Register, forgot-password, reset-password and guest are rate limited per IP (and per e-mail for register/forgot) in `lib/auth/rate-limit.ts`. The limiter is in-memory and per instance: behind several instances or serverless, back it with a shared store or add gateway limits. The client IP comes from `x-forwarded-for`, which is only trustworthy behind a proxy that sets it.
