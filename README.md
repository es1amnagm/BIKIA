# BIKIA
### Authentication Frontend
**B2B Marketplace for Industrial Surplus Materials**

BIKIA's authentication frontend provides a streamlined experience for account access, registration, and password recovery. Built with Next.js and React, it connects the user interface to authentication API routes while keeping sensitive configuration on the server.

---

## ✨ Features

- **Sign In:** Authenticate existing users using their email and password.
- **Integrated Account Creation:** Display the registration form within the login card instead of a separate page.
- **Two-Step Registration:** Collect personal information first, followed by company details.
- **International Phone Input:** Select a country dialing code using a searchable dropdown containing countries worldwide.
- **Egyptian Phone Validation:** Validate Egyptian mobile numbers for both personal and company phone fields.
- **Buyer / Seller Account Types:** Collected in the registration form. The backend register route has no account-type field (new companies are created with the OWNER role), so it is not sent.
- **Forgot Password:** Request a password reset using an email address.
- **Reset Password:** Set a new password using a single-use reset token.
- **Form Feedback:** Display validation errors, request failures, and service availability messages.
- **Session Management:** Maintain authentication sessions through signed, server-managed cookies.
- **Rate Limiting:** Apply request limits to supported authentication endpoints.
- **Environment-Aware Errors:** Provide actionable configuration errors during development and generic service errors in production.

## 📄 Application Pages

| Screen | Route | Description |
|---|---|---|
| Sign In | `/` | Login form with integrated account creation |
| Create Account | `/` | Two-step registration flow inside the login card |
| Forgot Password | `/forgot-password` | Request a password reset |
| Reset Password | `/reset-password?token=…` | Set a new password using a reset token |

## 📝 Account Registration

The account creation experience is integrated into the existing login card, providing a consistent interface without navigating to a separate registration page.

### Step 1: Personal Information
Users enter their personal details, including:

- Full name
- Email address
- Personal phone number
- Password and other required account fields

### Step 2: Company Information
Users provide the details needed to set up their business profile:

- Company name
- Company email
- Company phone number
- Company address
- Company description

The information collected across both steps is submitted together at the end of the registration process.

### 🌍 International Phone Input
- Search for countries by name or international dialing code.
- Select a country and its corresponding dialing code.
- Use Egypt (+20) as the default country.
- Store the phone number and country code in the expected format.

### 🇪🇬 Egyptian Phone Validation
Egyptian mobile numbers are validated for both personal and company phone fields.

- Accept 10-digit mobile numbers beginning with `1`.
- Accept 11-digit numbers beginning with `01`.
- Remove the leading zero from the 11-digit format before storing or submitting the normalized number.

### 🏢 Account Type
Users can select their account type:

- **Buyer** — For users looking to purchase surplus materials.
- **Seller** — For users offering surplus materials for sale.

The backend register route (`POST /api/auth/register`) has no account-type field, so this choice is collected in the form but is not sent to the backend.

## 🔄 Authentication Flow

### 1. Sign In
Users submit their email and password through the login form. The application forwards the authentication request to the configured backend and handles the resulting session and error states.

### 2. Account Registration
Users complete the two registration steps. Personal information, company details, phone numbers, and account type are collected and submitted together through the registration API.

### 3. Password Recovery
The password recovery process consists of two steps:

- **Request Reset:** Users submit their email address to request a password reset.
- **Confirm Reset:** Users open a reset link containing a token and submit a new password.

Reset tokens are generated and validated by the backend. They should be securely stored as hashes, expire after a limited period, and be usable only once.

### 4. Session & Security
- Signed session cookies are managed server-side.
- Authentication secrets and backend URLs remain server-only environment variables.
- Authentication endpoints apply rate limits to reduce abuse.
- Production errors avoid exposing internal configuration details.
- Missing backend configuration is reported instead of pretending an operation succeeded.

## 🛠️ Tech Stack

- **Next.js** — Application framework, routing, and server-side functionality.
- **React** — Component-based user interface.
- **JavaScript / TypeScript** — Application logic and type safety, depending on the files used.
- **Authentication API Routes** — Handle login, registration, and password recovery requests.
- **HTTP Cookies** — Maintain signed authentication sessions.
- **Git & GitHub** — Version control and collaboration.

## 🔌 Backend Integration

The web app talks to the Bikia backend through its own Next.js API routes (`app/api/*`). Every backend call goes to `{BACKEND_API_URL}/<route>` and uses only the documented backend routes:

| Web app route | Backend route |
|---|---|
| `POST /api/auth/login` | `POST /api/auth/login` |
| `POST /api/auth/register` | `POST /api/auth/register` (`{ companyData, userData }`) |
| `POST /api/auth/logout` | `POST /api/auth/logout` |
| `GET /api/auth/verify-email?token=` (email link) | `GET /api/auth/verify-email?token=` then `GET /api/auth/me` |
| `POST /api/auth/forgot-password` | `POST /api/auth/forget-password` |
| `POST /api/auth/reset-password` / `GET` (email link) | `POST /api/auth/reset-password?token=` (`{ newPassword }`) |
| `POST /api/listings` | `POST /api/listings/` |
| `POST /api/purchase-requests` | `POST /api/purchase-requests/` |
| `PATCH /api/purchase-requests/:id/approve` | `PATCH /api/purchase-requests/:requestId/approve` |
| `PATCH /api/purchase-requests/:id/cancel` | `PATCH /api/purchase-requests/:requestId/cancel` |

After login the backend's access token (15 min) and refresh token are kept in HTTP-only cookies on the web app's domain. When the access token is missing, the app gets a new one from `GET /api/auth/refresh-token`.

### Configuration

Set `BACKEND_API_URL` (for example `http://localhost:3000/api`) and `AUTH_SESSION_SECRET` (32+ characters). `npm run dev` creates `.env.development.local` with both and starts the web app on port **3001**, because the backend uses 3000. Set the backend's `CLIENT_URL` to the web app's URL (for example `http://localhost:3001`) so the links in verification and reset-password emails reach this app.

There is no local mock backend: if the backend is not running, sign-in and the other operations report that the service is unavailable instead of pretending to succeed.

## 🌱 About BIKIA

BIKIA is a B2B marketplace designed to connect businesses that have surplus industrial raw materials with buyers who can reuse them.

**BIKIA — Give Surplus Materials a Second Chance.**