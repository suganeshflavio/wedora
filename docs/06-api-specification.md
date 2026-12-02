# 6. REST API Endpoint Specification (`/api/v1`)

All REST endpoints return a uniform JSON envelope (`ApiResponse<T>` / `PaginatedResponse<T>`), validate query/params/body with Zod, and are documented via Swagger/OpenAPI at `/api/docs`.

List endpoints support standard query params: `?page=1&limit=20&sortBy=createdAt&sortOrder=desc&search=...`.

## 6.1 Health & System (`/api/v1/health`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Liveness & service status (`ok`, version, uptime) |
| `GET` | `/api/v1/health/ready` | Public | Readiness probe verifying PostgreSQL & Redis |

## 6.2 Authentication (`/api/v1/auth`)
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/otp/request` | Public (rate-limited) | Request mobile OTP (`mobileCountryCode`, `mobileNumber`, `purpose`) |
| `POST` | `/api/v1/auth/otp/verify` | Public (rate-limited) | Verify OTP, issue access + rotating refresh tokens |
| `POST` | `/api/v1/auth/login` | Public (rate-limited) | Email + password login for Admin/Org Staff |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie/Token | Rotate refresh token & issue fresh access JWT |
| `POST` | `/api/v1/auth/logout` | Authenticated | Revoke current refresh token session |
| `POST` | `/api/v1/auth/logout-all` | Authenticated | Revoke entire refresh token family for user |
| `GET` | `/api/v1/auth/me` | Authenticated | Current user + memberships + event assignments |

## 6.3 Super Admin (`/api/v1/admin`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/admin/analytics/overview` | `SUPER_ADMIN` | Platform KPIs, revenue, active matchmaking, charts |
| `GET` | `/api/v1/admin/organisations` | `SUPER_ADMIN` | List/filter/paginate organisations |
| `POST` | `/api/v1/admin/organisations` | `SUPER_ADMIN` | Provision organisation + initial owner invite |
| `PATCH` | `/api/v1/admin/organisations/:orgId/status` | `SUPER_ADMIN` | Activate / suspend organisation |
| `GET` | `/api/v1/admin/events` | `SUPER_ADMIN` | Cross-tenant event oversight list |
| `POST` | `/api/v1/admin/events` | `SUPER_ADMIN` | Create wedding event for an organisation |
| `GET` | `/api/v1/admin/users` | `SUPER_ADMIN` | Search/manage users across platform |
| `GET` | `/api/v1/admin/subscriptions/plans` | `SUPER_ADMIN` | List/create/update SaaS plans |
| `PATCH` | `/api/v1/admin/subscriptions/:subId` | `SUPER_ADMIN` | Override/update org subscription |
| `GET` | `/api/v1/admin/payments` | `SUPER_ADMIN` | Platform payment & ledger monitor |
| `GET` | `/api/v1/admin/reports` | `SUPER_ADMIN` | List safety & abuse reports |
| `PATCH` | `/api/v1/admin/reports/:reportId` | `SUPER_ADMIN` | Resolve/dismiss report + action |
| `GET` | `/api/v1/admin/audit-logs` | `SUPER_ADMIN` | Query immutable audit trail |
| `GET` / `PATCH` | `/api/v1/admin/settings` | `SUPER_ADMIN` | Feature flags & platform settings |

## 6.4 Organisations & Members (`/api/v1/organisations`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/organisations/current` | Org Member | Get scoped organisation profile |
| `PATCH` | `/api/v1/organisations/current` | `ORG_OWNER` | Update organisation details & branding |
| `GET` | `/api/v1/organisations/current/members` | `ORG_OWNER`, `ORG_ADMIN` | List staff members & pending invites |
| `POST` | `/api/v1/organisations/current/members` | `ORG_OWNER`, `ORG_ADMIN` | Invite staff member (`ORG_ADMIN` or `EVENT_MANAGER`) |
| `PATCH` | `/api/v1/organisations/current/members/:memberId` | `ORG_OWNER` | Update role / status |
| `DELETE` | `/api/v1/organisations/current/members/:memberId` | `ORG_OWNER` | Revoke member access |
| `GET` | `/api/v1/organisations/current/subscription` | `ORG_OWNER` | View current plan & usage |
| `GET` | `/api/v1/organisations/current/analytics` | `ORG_OWNER`, `ORG_ADMIN` | Org-wide events, guests, contributions |

## 6.5 Events & Invitations (`/api/v1/events`, `/api/v1/invitations`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/events` | Org / Event Scope | List events visible to user's tenant/event role |
| `POST` | `/api/v1/events` | `ORG_OWNER`, `ORG_ADMIN` | Create wedding event |
| `GET` | `/api/v1/events/:eventId` | Event Scope | Get event details (role-filtered fields) |
| `PATCH` | `/api/v1/events/:eventId` | `ORG_OWNER`, `ORG_ADMIN`, `EVENT_MANAGER`, `COUPLE` (profile subset) | Update event / couple profile |
| `POST` | `/api/v1/events/:eventId/managers` | `ORG_OWNER`, `ORG_ADMIN` | Assign `EVENT_MANAGER` or `COUPLE` to event |
| `GET` | `/api/v1/events/:eventId/invitations` | Event Ops | List event QR invitations |
| `POST` | `/api/v1/events/:eventId/invitations` | Event Ops | Generate cryptographic QR invitation link |
| `PATCH` | `/api/v1/events/:eventId/invitations/:invId` | Event Ops | Activate/deactivate invitation |
| `GET` | `/api/v1/invitations/:token/preview` | Public | Safe public preview (event title, couple names, date, cover) |
| `POST` | `/api/v1/invitations/:token/join` | Authenticated | Join wedding event creating `EventGuest` |

## 6.6 Guests & Matchmaking (`/api/v1/guests`, `/api/v1/matchmaking`, `/api/v1/matches`, `/api/v1/chat`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/guests/events` | `GUEST` | List all wedding events the authenticated user joined |
| `GET` | `/api/v1/events/:eventId/guests` | Event Ops | Paginated guest roster for event managers |
| `PATCH` | `/api/v1/events/:eventId/guests/:guestId/status` | Event Ops | Suspend / restore guest access |
| `GET` / `PATCH` | `/api/v1/guests/events/:eventId/profile` | `GUEST` (Self) | Manage event guest profile, photos, visibility & 18+ matchmaking opt-in |
| `DELETE` | `/api/v1/guests/me/account` | Authenticated | DPDP right-to-erasure / anonymization |
| `GET` | `/api/v1/matchmaking/:eventId/discover` | `GUEST` (Opted-in 18+) | Eligible opposite/preferred profiles in same event (excluding liked/skipped/blocked) |
| `POST` | `/api/v1/matchmaking/:eventId/swipe` | `GUEST` (Opted-in 18+) | Record `LIKE` or `SKIP`; atomically creates `Match` + `Conversation` if mutual |
| `POST` | `/api/v1/matchmaking/:eventId/block` | `GUEST` | Block another guest inside event |
| `POST` | `/api/v1/matchmaking/:eventId/report` | `GUEST` | Report guest/message for moderation |
| `GET` | `/api/v1/matches/:eventId` | `GUEST` | List mutual matches in event |
| `DELETE` | `/api/v1/matches/:eventId/:matchId` | `GUEST` | Unmatch user |
| `GET` | `/api/v1/chat/:eventId/conversations` | `GUEST` | List active match conversations |
| `GET` | `/api/v1/chat/:eventId/conversations/:convId/messages` | `GUEST` (Participant) | Cursor-paginated messages |
| `POST` | `/api/v1/chat/:eventId/conversations/:convId/messages` | `GUEST` (Participant) | Send message (REST fallback + Socket.IO broadcast) |

## 6.7 Gift Goals, Contributions & Payments (`/api/v1/gift-goals`, `/api/v1/contributions`, `/api/v1/payments`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/gift-goals/:eventId` | Public/Guest/Couple | List gift goals (visibility filtered by role) |
| `POST` | `/api/v1/gift-goals/:eventId` | `COUPLE` | Create new dream gift goal (target in paise) |
| `PATCH` | `/api/v1/gift-goals/:eventId/:goalId` | `COUPLE` | Edit goal details / visibility / order |
| `DELETE` | `/api/v1/gift-goals/:eventId/:goalId` | `COUPLE` | Soft-delete goal (blocked if settled contributions exist -> archive instead) |
| `GET` | `/api/v1/contributions/:eventId` | `COUPLE` / Event Ops / Public Messages | View contributions (only public messages shown publicly; couple sees full ledger summary) |
| `POST` | `/api/v1/contributions/:eventId/initiate` | `GUEST` / Public Guest Flow | Create `Contribution` + gateway `Payment` order with idempotency key |
| `POST` | `/api/v1/payments/verify` | `GUEST` / Authenticated | Verify checkout signature & sync status (or await webhook) |
| `POST` | `/api/v1/payments/webhooks/razorpay` | Signed Webhook (Raw Body) | HMAC-SHA256 verified idempotent settlement & ledger posting |
| `POST` | `/api/v1/payments/webhooks/cashfree` | Signed Webhook (Raw Body) | HMAC-SHA256 verified idempotent settlement & ledger posting |
| `GET` | `/api/v1/contributions/:contributionId/receipt` | Contributor / Couple / Ops | Retrieve digital receipt data / PDF URL |

## 6.8 Subscriptions, Notifications & Analytics (`/api/v1/subscriptions`, `/api/v1/notifications`, `/api/v1/analytics`)
| Method | Path | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/subscriptions/plans` | Public / Org | Public SaaS pricing tiers |
| `GET` | `/api/v1/notifications` | Authenticated | Paginated in-app notifications |
| `PATCH` | `/api/v1/notifications/:id/read` | Authenticated | Mark notification read |
| `GET` | `/api/v1/analytics/events/:eventId` | Event Ops / Couple | Registrations, opt-in rate, matches, gift velocity |
