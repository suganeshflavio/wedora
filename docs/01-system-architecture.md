# 1. System Architecture — Wedora

## 1.1 Architectural Goals

Wedora is a multi-tenant SaaS platform built for the Indian wedding industry, uniting two real-time consumer and financial experiences inside a strictly isolated multi-organisation control plane:

1. **Wedora Connect (Opt-In Wedding Matchmaking):** Event-scoped, 18+ consent-based social discovery, mutual matching, and real-time private chat exclusively among verified guests of the same wedding event.
2. **Wedora Dreams (Gift Goal Contributions):** Digital couple gift goals in INR (stored in integer paise) settled through compliant Indian payment gateway beneficiary routing (Razorpay Route / Cashfree Easy Split), without operating an unapproved internal wallet or holding funds on behalf of customers.

Key non-functional pillars:
- **Hard Multi-Tenant Isolation:** Every tenant-owned record carries `organisationId` (and event-owned records carry `eventId`), enforced in backend middleware, tenant-scoped repository queries, and PostgreSQL row/key constraints — never trusting client-supplied tenant IDs or roles.
- **Compliance & Privacy by Design (India DPDP Act):** Explicit opt-in consent timestamps, strict 18+ age verification for matchmaking, private profile field projection (never leaking phone numbers/emails between guests), blocking, abuse reporting, and verifiable account deletion/anonymization.
- **Dual-Theme Luxury Design System:** Derived directly from the attached Wedora interlocking-rings emblem (`#F4F0E5`, `#D6BA77`, `#AA8B48`, `#846729`) harmonized with Warm Ivory (`#FAF7F2`) and Royal Burgundy (`#7D263D`) for Light Mode, and Midnight Velvet Espresso (`#120E0C`, `#211A16`) with Luminous Champagne Gold (`#D6BA77`) and Rose-Burgundy (`#B23A58`) for Dark Mode.

---

## 1.2 High-Level System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Next.js App Router + Socket.IO Client)"]
        SA["Super Admin Portal<br/>/super-admin/*"]
        ORG["Organisation & Event Ops<br/>/organisation/* & /events/:eventId/*"]
        GUEST["Guest Mobile-First Web App<br/>/join/:token & /guest/*"]
        COUPLE["Couple Wedding & Dreams Page<br/>/couple/* & public gift showcase"]
    end

    subgraph Edge["Edge & Transport Security"]
        CDN["CDN / Reverse Proxy / TLS 1.3"]
        CORS["CORS Allowlist + Helmet + Rate Limiter"]
    end

    subgraph CoreAPI["Backend Core (Express.js + TypeScript Monolith, Modular Domain)"]
        REST["REST API Gateway (/api/v1/*)<br/>Zod Validation + OpenAPI Docs"]
        RBAC["Auth + RBAC + Tenant Isolation Middleware<br/>JWT + Org Membership + Event ACL"]
        WS["Socket.IO Realtime Gateway<br/>Event-Scoped Rooms & Match Chat"]
        BULL["BullMQ Background Workers<br/>Receipts, Emails, Cleanup, Push"]
    end

    subgraph Data["Persistence & State Layer"]
        PG[("PostgreSQL 16 + Prisma ORM<br/>ACID Transactions + Payment Ledger")]
        REDIS[("Redis 7<br/>OTP Cache, Revocation, Rate Limit,<br/>Socket Adapter & BullMQ")]
        S3[("Cloudflare R2 / AWS S3<br/>Presigned Image Uploads")]
    end

    subgraph External["Third-Party Providers (India-Ready)"]
        PGW["Razorpay / Cashfree<br/>Checkout, Webhooks & Beneficiary Split"]
        OTP["MSG91 / Firebase Auth<br/>Mobile OTP Delivery"]
        EMAIL["Resend<br/>Digital Receipts & Staff Invites"]
    end

    SA & ORG & GUEST & COUPLE --> CDN --> CORS
    CORS --> REST
    CORS --> WS
    REST --> RBAC --> PG
    RBAC --> REDIS
    WS --> REDIS
    WS --> PG
    REST --> S3
    REST --> PGW
    PGW -- "Signed Webhooks (HMAC)" --> REST
    REST --> BULL
    BULL --> REDIS
    BULL --> PG
    BULL --> OTP
    BULL --> EMAIL
```

---

## 1.3 Technology Stack Mapping

| Layer | Technologies | Architectural Responsibility |
| --- | --- | --- |
| **Web Frontend (`apps/web`)** | Next.js (App Router), React 19, TypeScript | SSR/CSR hybrid rendering, route-group isolation, SEO wedding pages |
| **UI & Styling** | Tailwind CSS v4, Ant Design v5, Framer Motion | Consumer mobile-first UI + Ant Design admin tables/analytics; synchronized dark/light tokens |
| **State & Forms** | Redux Toolkit, TanStack Query v5, React Hook Form, Zod | Auth/theme/UI slice in Redux; server cache in TanStack Query; shared Zod schemas |
| **Realtime Client** | Socket.IO Client | Live match alerts, instant 1:1 chat, live gift contribution progress |
| **Backend API (`apps/api`)** | Node.js 22, Express.js, TypeScript, Zod | Modular domain services, strict typed responses, OpenAPI/Swagger (`/api/docs`) |
| **ORM & Database** | Prisma ORM, PostgreSQL 16 | Normalized multi-tenant relational schema, atomic transactions, integer paise ledger |
| **Caching & Queues** | Redis 7, BullMQ, `@socket.io/redis-adapter` | Rate limiting, session revocation, async email/receipt/QR/notification jobs |
| **Object Storage** | Cloudflare R2 / AWS S3 | Direct browser-to-bucket presigned PUT URLs, MIME/size validation |
| **Payments** | Razorpay / Cashfree | Server-created orders, HMAC signature verification, idempotent webhook ledger, split beneficiary settlements |
| **Messaging** | MSG91 / Firebase (OTP), Resend (Email) | Indian mobile OTP login and transactional digital receipts |

---

## 1.4 Cross-Cutting Engineering Invariants

1. **Zero `any` Policy:** Strict TypeScript (`strict: true`, `noImplicitAny: true`) across `apps/web`, `apps/api`, `packages/shared-types`, and `packages/validation`.
2. **Integer Money Representation:** All monetary quantities (`targetAmountPaise`, `collectedAmountPaise`, `grossAmountPaise`, `platformFeePaise`, `gatewayFeePaise`, `netBeneficiaryPaise`, subscription prices) are stored and calculated in **integer paise** (`1 INR = 100 paise`).
3. **Server-Verified Payment Truth:** Contributions transition to `CAPTURED` **only** inside a serializable/atomic Prisma transaction triggered by HMAC-verified server-side gateway verification or signed webhook events — never from frontend callback success alone.
4. **Independent Deployability:** `apps/web` communicates exclusively over versioned HTTP REST (`/api/v1/*`) and Socket.IO namespaces; no backend database code or secrets are ever imported into `apps/web`.
