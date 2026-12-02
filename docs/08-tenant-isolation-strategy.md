# 8. Multi-Tenant Isolation Strategy

Multi-tenancy in Wedora is enforced using **defense-in-depth across four layers** so that Organisation A can never read, mutate, or infer data belonging to Organisation B, and guests at Wedding 1 can never access Wedding 2.

## Layer 1 — Request Context & Zero-Trust Parameter Binding

- Every authenticated request starts with `req.auth = { userId, globalRole, jti }` derived **only** from the verified JWT signature.
- Any `organisationId` or `eventId` supplied in request headers (`x-organisation-id`), route params (`:orgId`, `:eventId`), or request body is treated as **untrusted input** until validated against PostgreSQL membership tables:
  - **Organisation Scope (`requireOrgAccess(allowedRoles)`):** Queries `OrganisationMember` where `{ organisationId, userId, status: 'ACTIVE', deletedAt: null }` AND verifies `Organisation.status === 'ACTIVE'` (unless `SUPER_ADMIN`). Attaches verified `req.tenant = { organisationId, orgRole }` to the request.
  - **Event Scope (`requireEventAccess(allowedEventRoles)`):** Looks up `Event` by `eventId`, verifies the caller holds either an active `ORG_OWNER`/`ORG_ADMIN` role on `Event.organisationId`, an explicit `EventMember` assignment (`EVENT_MANAGER` / `COUPLE`) on `(eventId, userId)`, or an active `EventGuest` (`GUEST`) record on `(eventId, userId)` matching the route's permitted roles. Attaches `req.eventContext = { eventId, organisationId, effectiveRole, eventGuestId }`.

## Layer 2 — Scoped Repository & Service Queries

- Repository methods **require** explicit `organisationId` (and `eventId` for event resources) as mandatory typed parameters—never optional filters:
  ```ts
  // Example contract enforced across all services
  findEventGiftGoals(scope: { organisationId: string; eventId: string })
  ```
- Prisma queries always include `where: { id, organisationId, deletedAt: null }` (or `where: { id, organisationId, eventId, deletedAt: null }`) so even if a valid UUID from another tenant is guessed, the query returns `null` (`404 Not Found` / `403 Forbidden`), preventing cross-tenant IDOR (Insecure Direct Object Reference).

## Layer 3 — Database Schema Isolation & Event-Bound Matchmaking

- Every tenant-owned table includes `organisationId` indexed cleanly (`@@index([organisationId])`), and every event-scoped table (`EventInvitation`, `EventGuest`, `GuestProfile`, `Like`, `Match`, `Conversation`, `Message`, `GiftGoal`, `Contribution`, `Payment`, `PaymentLedgerEntry`) carries both `organisationId` and `eventId`.
- `User` has **no** single `eventId` or `organisationId` column; multi-org staff and multi-wedding guests work naturally via `OrganisationMember`, `EventMember`, and `EventGuest`.
- During matchmaking swipes (`POST /api/v1/matchmaking/:eventId/swipe`), a database transaction asserts both `fromGuest` and `toGuest` exist in `EventGuest` with the **exact same** `eventId` and `organisationId`, and both have `matchmakingOptIn: true` and `ageVerified18Plus: true`.

## Layer 4 — Socket.IO & Object Storage Isolation

- **Socket.IO Rooms:** Handshake middleware verifies the JWT, confirms active `EventGuest` status, and binds sockets strictly to verified match rooms (`event:{eventId}:conv:{conversationId}`). Emitting to a conversation requires verifying participant membership in `Match` + non-blocked status.
- **Object Storage Paths:** All uploaded media keys use deterministic tenant prefixes (`orgs/{organisationId}/events/{eventId}/...`), and private/sensitive exports use short-lived signed GET URLs verified per-tenant.
- **Automated Tenant-Isolation Test Suite:** Dedicated integration tests create Tenant A and Tenant B fixtures and assert `403/404` across every module (`events`, `staff`, `guests`, `matchmaking`, `chat`, `gift-goals`, `contributions`, `analytics`).
