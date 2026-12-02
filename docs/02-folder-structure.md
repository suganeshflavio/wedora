# 2. Application Folder Structure

Wedora uses an npm workspaces monorepo (`wedora/`) separating deployable applications (`apps/`) from shared contracts (`packages/`) and architectural specs (`docs/`).

```text
wedora/
├── .env.example                          # Root environment reference
├── .gitignore                            # Node, Next.js, build, env, Prisma ignores
├── docker-compose.yml                    # Local PostgreSQL 16 + Redis 7 services
├── package.json                          # Root workspace orchestration scripts
├── tsconfig.base.json                    # Shared strict TypeScript compiler options
├── README.md                             # Project overview, setup, stage tracker
│
├── docs/                                 # Complete Technical Architecture (1-10)
│   ├── 01-system-architecture.md
│   ├── 02-folder-structure.md
│   ├── 03-database-er-diagram.md
│   ├── 04-prisma-schema.md
│   ├── 05-rbac-permission-matrix.md
│   ├── 06-api-specification.md
│   ├── 07-authentication-flow.md
│   ├── 08-tenant-isolation-strategy.md
│   ├── 09-payment-flow-architecture.md
│   └── 10-ui-route-structure.md
│
├── packages/
│   ├── shared-types/                     # Zero-dependency TypeScript domain contracts
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       ├── api.types.ts              # ApiResponse<T>, PaginatedResponse<T>, ApiError
│   │       ├── auth.types.ts             # Roles, JWT claims, TenantContext, EventContext
│   │       ├── domain.types.ts           # Enums & DTO contracts across modules
│   │       └── theme.types.ts            # Brand color tokens (light & dark)
│   │
│   └── validation/                       # Shared Zod validation schemas (FE + BE)
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── common.schema.ts          # Pagination, sorting, UUID, Indian mobile, paise
│           └── auth.schema.ts            # OTP request/verify, password login, refresh
│
├── apps/
│   ├── api/                              # Express.js + TypeScript + Prisma Backend
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # Full normalized multi-tenant PostgreSQL schema
│   │   │   ├── migrations/               # Versioned Prisma SQL migrations
│   │   │   └── seed.ts                   # Idempotent seed script (Stage 1+)
│   │   ├── src/
│   │   │   ├── app.ts                    # Express app factory (security, CORS, routes, errors)
│   │   │   ├── server.ts                 # HTTP server + Socket.IO + graceful shutdown
│   │   │   ├── config/                   # Env validation, logger, Prisma, Redis, Swagger
│   │   │   │   ├── env.ts
│   │   │   │   ├── prisma.ts
│   │   │   │   └── swagger.ts
│   │   │   ├── middlewares/              # Cross-cutting security & tenant guards
│   │   │   │   ├── error-handler.ts
│   │   │   │   ├── request-context.ts
│   │   │   │   ├── validate.ts
│   │   │   │   ├── auth.middleware.ts    # (Stage 1)
│   │   │   │   ├── rbac.middleware.ts    # (Stage 1)
│   │   │   │   └── tenant.middleware.ts  # (Stage 2-3)
│   │   │   ├── modules/                  # Domain-driven modular architecture
│   │   │   │   ├── auth/                 # Stage 1: OTP, JWT, refresh rotation, logout
│   │   │   │   ├── users/                # Stage 1: User account & DPDP deletion
│   │   │   │   ├── organisations/        # Stage 2: Super Admin org lifecycle & settings
│   │   │   │   ├── organisation-members/ # Stage 3: Org owners, admins, event managers
│   │   │   │   ├── events/               # Stage 3: Wedding events & couple assignments
│   │   │   │   ├── invitations/          # Stage 4: Secure QR tokens & invitation flows
│   │   │   │   ├── guests/               # Stage 4-5: EventGuest & GuestProfile CRUD
│   │   │   │   ├── matchmaking/          # Stage 5: 18+ discovery, likes, skips, blocks
│   │   │   │   ├── matches/              # Stage 6: Mutual matches & unmatch
│   │   │   │   ├── chat/                 # Stage 6: Match conversations & Socket.IO sync
│   │   │   │   ├── gift-goals/           # Stage 7: Couple wedding gift goals
│   │   │   │   ├── contributions/        # Stage 7: Contribution intent & digital receipts
│   │   │   │   ├── payments/             # Stage 7: Gateway orders, HMAC, webhooks, ledger
│   │   │   │   ├── subscriptions/        # Stage 2/3: SaaS plans & org subscriptions
│   │   │   │   ├── notifications/        # Stage 8: In-app, SMS, email notifications
│   │   │   │   ├── reports/              # Stage 5/8: Abuse reports & moderation
│   │   │   │   ├── analytics/            # Stage 2/3/8: Platform, org & event analytics
│   │   │   │   └── audit-logs/           # Stage 2/8: Immutable compliance audit stream
│   │   │   ├── services/                 # Shared external integrations (R2, OTP, Resend, QR)
│   │   │   ├── sockets/                  # Socket.IO server & event-scoped rooms
│   │   │   ├── jobs/                     # BullMQ queue definitions & workers
│   │   │   ├── utils/                    # AppError, asyncHandler, crypto, paise helpers
│   │   │   └── types/                    # Express Request augmentations
│   │   └── tests/                        # Unit, integration, tenant-isolation, webhook tests
│   │
│   └── web/                              # Next.js App Router Frontend
│       ├── .env.example
│       ├── next.config.ts
│       ├── package.json
│       ├── tsconfig.json
│       ├── postcss.config.mjs
│       ├── public/
│       │   └── brand/                    # High-res SVG & PNG logo marks (light/dark/transparent)
│       └── src/
│           ├── app/                      # Next.js App Router pages & layouts
│           │   ├── favicon.ico           # Multi-size generated favicon
│           │   ├── icon.svg              # Light/dark adaptive vector icon
│           │   ├── apple-icon.png        # 180x180 iOS touch icon
│           │   ├── globals.css           # Tailwind v4 + Light & Dark CSS custom properties
│           │   ├── layout.tsx            # Root providers (Redux, Query, AntD, Theme)
│           │   ├── page.tsx              # Wedora brand showcase & portal entry
│           │   ├── (super-admin)/super-admin/...
│           │   ├── (organisation)/organisation/...
│           │   ├── (events)/events/[eventId]/...
│           │   ├── (guest)/join/[invitationToken]/...
│           │   ├── (guest)/guest/...
│           │   └── (couple)/couple/...
│           ├── components/
│           │   ├── brand/                # BrandLogo, ThemeToggle, LuxuryBackdrop
│           │   ├── layout/               # DashboardShell, GuestMobileNav
│           │   └── ui/                   # Reusable Buttons, Inputs, Modals, Tables, States
│           ├── store/                    # Redux Toolkit store & slices (theme, authSession)
│           ├── providers/                # RootProviders (AntD ConfigProvider light/dark, Query)
│           ├── services/                 # Typed API client modules (no API logic in UI!)
│           ├── hooks/                    # Custom TanStack Query & Socket hooks
│           ├── styles/                   # Ant Design light/dark theme token presets
│           └── lib/                      # Formatting (INR paise), env config, utilities
```
