# Subscription Manager

Track every subscription, know exactly what it costs you each month, and never get surprised by a renewal again.

A full-stack MERN app with a mobile-first, installable (PWA) frontend — built so it can later ship as an iOS app via Capacitor or React Native against the same API.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react) ![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite) ![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss) ![Node](https://img.shields.io/badge/Node-Express-339933?logo=node.js) ![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb)

## Features

- **Simple login** — sign up with name, email, optional phone and password; log in with **email or phone number** + password. No OTP. Forgot password sends a secure reset link by email. (Phone OTP can be added later — `phone`/`phoneVerified`/`authProvider` fields are already in place.)
- **Dashboard that answers the money question** — monthly spend, yearly spend, active count, renewals due in 7 days, upcoming-renewals strip with days-left badges, and a category breakdown.
- **Rich subscriptions** — service presets (Netflix, Spotify, Hotstar, ChatGPT…), brand-colour avatars, categories, price + currency (₹ INR default), weekly/monthly/quarterly/yearly billing, auto-calculated next renewal date (auto-advances when a date passes), status (active / trial / paused / cancelled), trial end date, reminder days, payment method, website, notes.
- **Find anything fast** — search, category/status filters, sort by renewal/price/name, duplicate detection with a warning before you add the same service twice.
- **Export** — one-tap CSV export of all subscriptions.
- **Renewal reminders** — `POST /subscriptions/reminders/run` emails you about renewals due within each subscription's reminder window (Resend). Safe no-op if email isn't configured.
- **Settings** — profile, direct password change, password-confirmed email change, CSV export, delete account.
- **PWA / iOS-ready** — installable manifest + service worker, `viewport-fit=cover` safe-area handling, mobile bottom tab bar, touch-friendly bottom-sheet modals, decoupled REST API.
- **Hardened backend** — input validation with field errors, field whitelisting (no mass-assignment), rate limiting on auth endpoints, security headers, env-driven CORS, consistent JWT handling, hashed single-use reset tokens.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 3, Redux Toolkit, React Router, Axios |
| Backend | Node.js, Express, Mongoose (MongoDB), JWT (cookie + Bearer), bcryptjs, Resend |
| Deploy | Frontend on Netlify (https://subscriptionmanager.netlify.app), backend serverless on Vercel (https://subscription-manager-api-gilt.vercel.app) |

## Quick start

### Backend

```bash
cd backend
npm install
cp .env.example .env   # fill in MONGO_URI, JWT_SECRET, etc.
npm run dev            # nodemon, http://localhost:8080
npm test               # unit tests (renewal/money math)
```

| Env var | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `PORT` | API port (default 8080) |
| `JWT_SECRET` | **Required in production** — long random string |
| `NODE_ENV` | `production` enables secure cross-site cookies |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `FRONTEND_URL` | Used in password-reset email links |
| `RESEND_API_KEY` | Optional — enables reset + reminder emails |
| `EMAIL_FROM` | Sender, e.g. `Subscription Manager <you@yourdomain>` |

### Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
npm run build          # production build to dist/
```

Set `VITE_API_URL` to point at your backend (defaults to the deployed Vercel API).

## API overview

All `/subscriptions` routes and account routes require auth (JWT cookie or `Authorization: Bearer <token>`).

| Method | Route | Description |
|---|---|---|
| POST | `/auth/register` | `{name, email, phone?, password}` |
| POST | `/auth/login` | `{identifier, password}` — identifier = email **or** phone |
| POST | `/auth/logout` | Clear session cookie |
| GET | `/auth/check` | Current user |
| PUT | `/auth/reset-password` | Change password (current + new) |
| PUT | `/auth/reset-username` | Change email (password-confirmed) |
| POST | `/auth/forgot-password` | Email a reset link (always generic 200) |
| POST | `/auth/reset-password-token` | `{token, newPassword}` |
| DELETE | `/auth/delete-account` | Delete account + subscriptions |
| GET | `/subscriptions` | List (sorted by next renewal, dates auto-advanced) |
| POST | `/subscriptions` | Create (409 `DUPLICATE` unless `force:true`) |
| PUT/PATCH | `/subscriptions/:id` | Update |
| DELETE | `/subscriptions/:id` | Delete |
| GET | `/subscriptions/analytics` | Monthly/yearly totals, by category/currency, upcoming |
| GET | `/subscriptions/upcoming?days=30` | Renewals due soon |
| POST | `/subscriptions/reminders/run` | Email own due-soon renewals |
| GET | `/health` | `{status, service, db, uptime}` |

Validation errors return `400 {message, errors:[…]}`.

## Deployment notes

- Backend on Vercel (project `subscription-manager-api`, serverless Express via `backend/api/index.js` + `backend/vercel.json`): set the env vars above (`MONGO_URI`, `JWT_SECRET`, `NODE_ENV=production`, `FRONTEND_URL` + `CORS_ORIGINS` to the frontend URL). MongoDB Atlas network access must allow `0.0.0.0/0` (Vercel IPs are dynamic). Also runs anywhere with `npm start` in `backend/` (e.g. Render).
- Frontend on Netlify (https://subscriptionmanager.netlify.app): build config in `netlify.toml` (base `frontend`, `npm run build`, publish `dist`, SPA rewrite included). Optionally set `VITE_API_URL`; it defaults to the Vercel API.
- Schedule reminders by calling `POST /subscriptions/reminders/run` daily (e.g. Vercel Cron / GitHub Actions) with a user token, or extend it to a server-side job.

## iOS roadmap

1. **Now:** installable PWA (Add to Home Screen) with safe-area + bottom-tab UX.
2. **Next:** wrap with [Capacitor](https://capacitorjs.com) — `npm i @capacitor/core @capacitor/cli`, `npx cap init`, point `webDir` at `frontend/dist`, add iOS platform; the API already supports Bearer-token auth for native clients.
3. **Later:** optional phone-OTP login (`authProvider: 'phone-otp'`, `phoneVerified` flag already modelled) and push notifications for renewals.

## Screenshots

> Screenshots in `screenshots/` predate the 2026 revamp — refresh them after redeploying.

## License

MIT
