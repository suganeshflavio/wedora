# 9. Payment Flow & Compliant Beneficiary Settlement Architecture

Wedora Dreams handles wedding gift contributions in INR without holding customer funds in an internal wallet. Payments use **Razorpay Route** (or **Cashfree Easy Split**) so funds collected from guests settle directly to the verified Couple / Organisation beneficiary linked account, minus gateway charges and Wedora's platform fee.

## 9.1 End-to-End Contribution & Settlement Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Guest as Wedding Guest
    participant Web as Next.js Checkout UI
    participant API as Express Payments API
    participant DB as PostgreSQL (Prisma TX)
    participant GW as Razorpay / Cashfree Gateway
    participant Mail as BullMQ + Resend

    Guest->>Web: Chooses Gift Goal + Amount (e.g., ₹5,000 = 500000 paise)
    Web->>API: POST /api/v1/contributions/:eventId/initiate (Idempotency-Key)
    API->>DB: Verify Event & GiftGoal visibility; check existing Idempotency-Key
    API->>API: Compute integer paise split:<br/>gross = 500000, platformFee = 10000, net = 490000
    API->>GW: Create Gateway Order + Split Transfer instructions (Linked Account)
    GW-->>API: gatewayOrderId
    API->>DB: TX: Create Contribution (PENDING) + Payment (CREATED)
    API-->>Web: 201 Created { gatewayOrderId, amountPaise, keyId }

    Web->>GW: Open Razorpay/Cashfree Checkout SDK
    Guest->>GW: Completes UPI / Card / NetBanking payment
    GW-->>Web: Returns { paymentId, orderId, signature }

    par Frontend Verify Call
        Web->>API: POST /api/v1/payments/verify (HMAC signature)
        API->>API: Verify HMAC-SHA256; return authoritative DB status
    and Authoritative Gateway Webhook
        GW->>API: POST /api/v1/payments/webhooks/razorpay (Raw body + X-Razorpay-Signature)
        API->>API: Verify Webhook HMAC Signature
        API->>DB: TX: Insert PaymentWebhookEvent (unique gatewayEventId)<br/>If duplicate -> return 200 OK idempotently
        API->>DB: TX: Update Payment -> CAPTURED, Contribution -> CAPTURED,<br/>GiftGoal.collectedAmountPaise += grossAmountPaise,<br/>Insert PaymentLedgerEntry rows (GROSS, PLATFORM_FEE, GATEWAY_FEE, BENEFICIARY_SETTLEMENT)
        API->>Mail: Enqueue Digital Receipt + Couple Notification
        API-->>GW: 200 OK
    end
```

## 9.2 Accounting & Ledger Separation

For every captured payment, Wedora records immutable double-entry style `PaymentLedgerEntry` rows (all in integer paise):
1. `GROSS_CAPTURE` (`CREDIT` -> `GATEWAY_ESCROW`) — Full guest payment (`grossAmountPaise`).
2. `GATEWAY_FEE` (`DEBIT` -> `GATEWAY_COST`) — Acquiring fee reported by gateway webhook (reconciled on settlement event).
3. `PLATFORM_FEE` (`DEBIT` -> `PLATFORM_REVENUE`) — Wedora SaaS transaction fee (`platformFeePaise`).
4. `BENEFICIARY_SETTLEMENT` (`DEBIT` -> `COUPLE_BENEFICIARY`) — Net transfer routed to couple's verified linked beneficiary account (`gatewayTransferId`).

## 9.3 Safety & Anti-Fraud Rules

- **Never trust frontend status:** If the user closes the browser after paying UPI, the signed webhook (`payment.captured` / `order.paid`) still completes settlement, updates `GiftGoal`, generates a receipt number (`WDR-YYYY-XXXXXX`), and notifies both guest and couple.
- **Idempotency Keys:** Client sends an `Idempotency-Key` UUID per checkout attempt to avoid duplicate orders on double-tap or poor wedding venue connectivity.
- **Duplicate Webhook Guard:** `PaymentWebhookEvent.gatewayEventId` has a PostgreSQL `UNIQUE` constraint inside the transaction; duplicate deliveries return `200 OK` without double-incrementing `GiftGoal.collectedAmountPaise`.
- **Refund Handling:** `refund.processed` webhook posts a `REFUND_DEBIT` ledger entry, marks `Contribution` / `Payment` as `REFUNDED`, and decrements `GiftGoal.collectedAmountPaise` atomically.
