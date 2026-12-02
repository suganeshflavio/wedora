# 7. Authentication & Session Lifecycle Flow

Wedora supports two passwordless/password auth paths unified under a single JWT + rotating refresh token session engine:
1. **Mobile OTP Flow (Primary for Guests & Couples):** Guests scan an event QR code (`/join/:token`), verify via Indian mobile number + 6-digit OTP (MSG91 / Firebase), and receive short-lived JWT access tokens + rotating `HttpOnly` refresh cookies (plus Bearer fallback for mobile/API clients).
2. **Email + Password + Optional 2FA/OTP Flow (Super Admin & Organisation Staff):** Argon2id/bcrypt (`>=12` rounds) password hashing + session tracking.

```mermaid
sequenceDiagram
    autonumber
    actor G as Guest / Staff
    participant W as Next.js Web App
    participant A as Express Auth API
    participant R as Redis (Rate Limit & Revocation)
    participant DB as PostgreSQL (Prisma)
    participant SMS as MSG91 / Firebase

    G->>W: Scans QR /join/:token -> enters +91 mobile
    W->>A: POST /api/v1/auth/otp/request
    A->>R: Check IP + Mobile rate limit (max 5/15m)
    A->>DB: Store SHA-256(OTP + salt) in OtpChallenge (5m TTL)
    A->>SMS: Dispatch OTP SMS
    A-->>W: 200 OK (challengeId, maskedMobile)

    G->>W: Submits 6-digit OTP
    W->>A: POST /api/v1/auth/otp/verify
    A->>DB: Verify OTP hash, check attempts <= 5, mark verifiedAt
    A->>DB: Upsert User + create AuthSession (familyId, refreshTokenHash)
    A-->>W: 200 OK + Access JWT (15m) + HttpOnly Secure Refresh Cookie (30d)

    Note over W,A: Subsequent Refresh Token Rotation
    W->>A: POST /api/v1/auth/refresh
    A->>DB: Lookup AuthSession by refreshTokenHash
    alt Token already rotated or revoked (Reuse Detected!)
        A->>DB: Revoke ENTIRE session family (familyId)
        A->>R: Blacklist active JTI until expiry
        A-->>W: 401 Session Compromised - Re-authenticate
    else Valid unrevoked session
        A->>DB: Mark old session revoked, insert new AuthSession in same family
        A-->>W: 200 OK + New Access JWT + New Refresh Cookie
    end
```

## Security Controls in Auth

- **JWT Access Token Claims (Minimal):** `{ sub: userId, jti, globalRole, iat, exp }` — **no** mutable list of all orgs/events baked into long-lived tokens, preventing stale authorization after a staff member is removed! Instead, tenant/event membership is fetched (and short-cached in Redis with immediate invalidation on role change) during request authorization.
- **Refresh Token Reuse Detection:** Every refresh token is single-use and belongs to a `familyId`. If a stolen previous refresh token is replayed, the entire `familyId` is immediately revoked in PostgreSQL and active JTIs are blacklisted in Redis.
- **Session Revocation:** Logout invalidates the current `AuthSession` and pushes the access token `jti` into Redis until its 15-minute TTL expires.
- **Presigned Upload Security:** Profile and couple wedding photos use authenticated presigned R2/S3 URLs restricted by MIME (`image/jpeg`, `image/png`, `image/webp`), max size (`5 MB`), and random UUID object keys scoped to `orgId/eventId/userId`.
