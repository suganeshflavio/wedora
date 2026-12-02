# 3. Database Entity-Relationship (ER) Diagram

Every tenant entity is explicitly anchored to `Organisation` and, where event-scoped, to `Event`. A user can participate in multiple organisations (`OrganisationMember`), manage or own specific events (`EventMember`), and attend multiple weddings (`EventGuest`).

```mermaid
erDiagram
    User ||--o{ AuthSession : "holds"
    User ||--o{ OrganisationMember : "joins"
    User ||--o{ EventMember : "assigned to"
    User ||--o{ EventGuest : "attends as"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "performs"

    Organisation ||--o{ OrganisationMember : "employs"
    Organisation ||--o{ Subscription : "subscribes"
    SubscriptionPlan ||--o{ Subscription : "defines"
    Organisation ||--o{ Event : "hosts"

    Event ||--o{ EventMember : "managed by / couple"
    Event ||--o{ EventInvitation : "issues QR"
    Event ||--o{ EventGuest : "registers"
    Event ||--o{ GiftGoal : "defines"
    Event ||--o{ Like : "scopes"
    Event ||--o{ Match : "scopes"
    Event ||--o{ Contribution : "tracks"

    EventInvitation ||--o{ EventGuest : "onboards"
    EventGuest ||--o| GuestProfile : "creates profile"
    EventGuest ||--o{ Like : "sends/receives"
    EventGuest ||--o{ GuestBlock : "blocks/blocked"
    EventGuest ||--o{ Match : "matches in"
    Match ||--|| Conversation : "opens"
    Conversation ||--o{ Message : "contains"

    GiftGoal ||--o{ Contribution : "receives"
    Contribution ||--o{ Payment : "settled via"
    Payment ||--o{ PaymentLedgerEntry : "posts double-entry"
    PaymentWebhookEvent }o--o| Payment : "verifies"
    Event ||--o{ UserReport : "receives reports"
```

## Key Relational & Integrity Guarantees

1. **Multi-Wedding Guest Identity:** `User` does **not** have an `eventId` column. Instead, `EventGuest` represents the `(eventId, userId)` join entity, and `GuestProfile` belongs 1:1 to `EventGuest`. Therefore, a guest attending two weddings can opt into matchmaking at Wedding A while staying completely private or un-opted at Wedding B.
2. **Event-Locked Matchmaking:** Both `Like` and `Match` store `organisationId` and `eventId`, and reference `EventGuest.id` (which is itself bound to `eventId`). Service transactions verify `fromGuest.eventId === toGuest.eventId === eventId` so cross-wedding matches are structurally impossible.
3. **Symmetric Match Deduplication:** `Match` orders `(guestAId, guestBId)` lexicographically (`guestAId < guestBId`) with `@@unique([eventId, guestAId, guestBId])`, preventing duplicate reverse match rows under concurrent mutual likes.
4. **Integer Paise & Auditable Ledger:** `GiftGoal`, `Contribution`, `Payment`, and `PaymentLedgerEntry` store all amounts as `Int` in paise (`INR`), and `PaymentWebhookEvent.gatewayEventId` enforces idempotent webhook processing.
