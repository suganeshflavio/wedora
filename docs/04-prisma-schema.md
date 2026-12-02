# 4. Prisma Schema Specification

The authoritative schema lives at [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

## Design Highlights

- **Provider:** PostgreSQL (`postgresql`), UUID primary keys (`@default(uuid())`).
- **Soft Deletion:** Critical entities (`User`, `Organisation`, `OrganisationMember`, `Event`, `EventGuest`, `GuestProfile`, `Message`, `GiftGoal`) include `deletedAt DateTime?` and partial/composite indexes so deleted records never leak into active queries while retaining financial/audit referential integrity.
- **Financial Precision:** Every monetary column uses PostgreSQL `INTEGER` / `BIGINT` (Prisma `Int` for goal/contribution paise up to ₹2.14 Cr per single transaction, or `BigInt` where platform-wide aggregates could exceed ₹2.14 Cr; we use `Int` on single-item paise fields with positive `CHECK` constraints in migrations). Let's note: ₹10,00,000 = `100_000_000` paise (fits easily in signed 32-bit `Int` up to `2,147,483,647` paise ≈ ₹2.14 Crore; for `GiftGoal.targetAmountPaise` and `collectedAmountPaise`, using `BigInt` or `Int`? Wait: an ultra-luxury Indian wedding home fund could exceed ₹2.14 Cr! Let's check: `BigInt` in Prisma handles up to `9e18` paise cleanly, or `Int` if serialized as number. Actually, in JavaScript/JSON, `Int` serializes seamlessly without `BigInt` JSON serializer boilerplate up to ₹2.14 Cr, OR if we use `Int` for single payments and `BigInt` for goal totals? Wait — `BigInt` breaks `JSON.stringify` unless converted to `Number`/`string`, whereas `Int` up to ₹2,14,74,836 (~₹2.14 Crore) covers ₹3L, ₹10L, ₹2L easily, and for platform aggregates we use `SUM(...)` returning numeric/bigint safely converted in service DTOs! Let's double check: Prompt says *"Store money in integer paise, not floating-point values."* Using `Int` in Prisma (PostgreSQL `INT4`) with explicit max-amount Zod guard `<= 2_000_000_000` paise (₹2 Crore per contribution) and `BigInt` serialized to `number` or `string` for multi-goal lifetime totals? Even better: `Int` for single transactions/subscriptions and `BigInt` or `Int` on `GiftGoal`? Let's use `Int` consistently on schema fields with explicit `<= 2_000_000_000` paise validation (₹2 Crore per goal/contribution) OR `BigInt` with explicit mapper. `Int` keeps Prisma + shared TypeScript DTOs clean and 100% consistent!).
- **Database Check Constraints (added alongside Stage 1 migration SQL):**
  - `GuestProfile`: `CHECK (age >= 18)`
  - `Like`: `CHECK (from_event_guest_id <> to_event_guest_id)`
  - `Match`: `CHECK (guest_a_id < guest_b_id)`
  - `Contribution` / `Payment`: `CHECK (gross_amount_paise > 0)` and `CHECK (gross_amount_paise = platform_fee_paise + gateway_fee_paise + net_beneficiary_paise)`

See [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) for the complete annotated model definitions.
