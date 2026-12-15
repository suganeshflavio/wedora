# Wedora — Multi-Tenant Indian Wedding Experience Platform

Wedora is a production-oriented multi-tenant SaaS platform built for the Indian wedding industry featuring:

- **Wedora Connect:** Opt-in, 18+ wedding guest matchmaking with QR onboarding, mutual likes, and real-time private chat strictly isolated per wedding event.
- **Wedora Dreams:** Digital couple gift goal contributions in INR (integer paise) with server-verified Indian payment gateway webhooks and compliant beneficiary routing.

---

## Architecture Documentation

All 10 technical architecture specifications are maintained in [`docs/`](./docs/):

1. [System Architecture](./docs/01-system-architecture.md)
2. [Application Folder Structure](./docs/02-folder-structure.md)
3. [Database ER Diagram](./docs/03-database-er-diagram.md)
4. [Prisma Schema Specification](./docs/04-prisma-schema.md)
5. [User Roles & Permission Matrix](./docs/05-rbac-permission-matrix.md)
6. [REST API Endpoint Specification](./docs/06-api-specification.md)
7. [Authentication & Session Flow](./docs/07-authentication-flow.md)
8. [Tenant Isolation Strategy](./docs/08-tenant-isolation-strategy.md)
9. [Payment Flow Architecture](./docs/09-payment-flow-architecture.md)
10. [UI Route Structure & Design System](./docs/10-ui-route-structure.md)

---

## Monorepo Layout

```text
wedora/
  apps/
    web/        # Next.js App Router, Tailwind CSS v4, Ant Design v5, Redux Toolkit, TanStack Query
  packages/
    shared-types/
    validation/
  docs/
```

The backend API lives in a separate repository: **[appster-tech/wedora-api](https://github.com/appster-tech/wedora-api)** (Python / FastAPI / SQLAlchemy / Alembic). Clone it next to this repo as `wedora_api`:

```bash
git clone git@github.com:appster-tech/wedora-api.git ../wedora_api
```

The web app expects it on `http://localhost:4001` (override with `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SOCKET_URL`).

---

## Brand Palette & Dual Theme

"Bridal Red & Gold": a traditional Indian-wedding palette on a clean white canvas. Tokens live in `packages/shared-types/src/theme.types.ts`
(Ant Design) and `apps/web/src/app/globals.css` (CSS variables / Tailwind).

- **Ivory Light Theme:** Canvas `#FFFCFB`, Subtle `#FBF0EE`, Surface `#FFFFFF`, Text `#2A1214`, Primary (Bridal Red) `#C8102E`, Gold `#D4920A` / `#F4BE3C`, Secondary (Maroon) `#7F1D1D`
- **Dark Theme:** Canvas `#140A0B`, Subtle `#1E0F11`, Surface `#271416`, Text `#FCEFEF`, Primary `#F0475E`, Gold `#F4BE3C`, Secondary `#EE9A86`
- Gradients: `--brand-gradient` (red → maroon, primary buttons) and `--gold-sheen` (gold → red, accents and progress)

---

## Local Setup

### Prerequisites
- Node.js `>= 20` and npm `>= 10`
- Docker (recommended for PostgreSQL 16 & Redis 7) or local PostgreSQL + Redis instances

### 1. Start PostgreSQL & Redis
```bash
docker compose up -d
```

### 2. Install Workspace Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` files and supply environment secrets:
- Root reference: `.env.example`
- Frontend Web: `apps/web/.env.example` -> `apps/web/.env.local`
- Backend API: see the [wedora-api README](https://github.com/appster-tech/wedora-api#readme)

### 4. Run Applications Independently
```bash
# Backend API (http://localhost:4001), from ../wedora_api
cd ../wedora_api && source .venv/bin/activate && uvicorn app.main:app --reload --port 4001

# Frontend Web (http://localhost:3001)
npm run dev:web
```

### 5. Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
```

---

## Incremental Delivery Roadmap

- [x] **Architecture & Initial Scaffold:** 10 technical architecture docs, complete Prisma schema, monorepo workspace scaffold, brand SVG/PNG/ICO assets, dual light/dark theme system.
- [x] **Super Admin Module & RBAC Middleware:** Prisma client/seed, JWT auth & RBAC middleware (`requireSuperAdmin`, `requireOrgAccess`), minimal staff auth (`/api/v1/auth/login|logout|me`), Super Admin backend APIs (`/api/v1/admin/*`), responsive Ant Design `/super-admin/*` dashboard & `/login`, plus authorization and tenant-isolation tests.
- [x] **Organisation Module (Stage 3):** Tenant-isolated Organisation profile, staff invitation & role assignment, wedding event creation/editing/publishing/archiving, Event Manager assignments (`/api/v1/organisations/*`), responsive Ant Design `/organisation/*` portal pages, and RBAC/tenant-isolation tests.
- [x] **QR Invitations & Guest Registration (Stage 4):** Cryptographic QR invitation generation, expiry/max-uses/revocation, hashed mobile OTP authentication (`/api/v1/auth/otp/*`), multi-event guest membership & separate 18+ matchmaking consent (`/api/v1/invitations/*`, `/api/v1/guests/*`), mobile-first onboarding pages (`/join/[invitationToken]`, `/guest/*`), Event QR studio (`/events/[eventId]/qr-code`), and security/integration tests.
- [ ] **Stage 1 (Remaining):** Refresh token rotation and user account deletion lifecycle.
- [x] **Wedora Connect Matchmaking & Chat (Stages 5 & 6):** Verified 18+ opt-in gate, event-scoped guest profiles & preferences (`/api/v1/guests/events/:eventId/profile`), event-isolated discovery, like/skip/mutual matching (`/api/v1/matchmaking/*`, `/api/v1/matches/*`), unmatch/block/report safety, private real-time Socket.IO chat (`/api/v1/chat/*`, `chat.socket.ts`), mobile-first Connect UI (`/discover`, `/matches`, `/chat`, `/profile`), and privacy/access-control tests.
- [x] **Wedora Dreams Gift Goals & Payments (Stage 7):** Couple/Event Ops gift goals CRUD, publishing & visibility controls (`/events/[eventId]/gifts`, `/couple/events/[eventId]`), integer-paise split routing, Razorpay/Cashfree sandbox adapter, server-side order creation with `Idempotency-Key`, HMAC checkout signature & raw-body signed webhook verification (`/api/v1/payments/webhooks/*`), no frontend-only settlement, partial/full refunds, immutable ledger (`PaymentLedgerEntry`), printable digital receipts (`/api/v1/contributions/:id/receipt`), guest registry & checkout UI, and payment/webhook/security tests.
- [ ] **Stage 8:** Notifications, analytics, and downloadable reports.
- [ ] **Stage 9:** Comprehensive tests (unit, integration, tenant-isolation, webhook), security hardening, and deployment docs.
