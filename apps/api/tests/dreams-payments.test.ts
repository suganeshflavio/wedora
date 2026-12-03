import { createHmac, randomUUID } from 'node:crypto';
import http from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

function signRazorpayCheckout(orderId: string, paymentId: string): string {
  return createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function signRazorpayWebhookRaw(rawBody: string): string {
  return createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(Buffer.from(rawBody, 'utf8'))
    .digest('hex');
}

describe('Wedora Dreams Gift Goals, Sandbox Gateway, Signed Webhooks, Idempotency & Refunds', () => {
  const { db, store } = createInMemoryPrisma();
  let server: http.Server;
  let baseUrl: string;

  const orgAId = randomUUID();
  const orgBId = randomUUID();
  const event1Id = randomUUID();
  const event2Id = randomUUID();

  const orgAdminUserId = randomUUID();
  const coupleUserId = randomUUID();
  const guest1UserId = randomUUID();
  const guest2UserId = randomUUID(); // Same wedding 1, tests receipt isolation
  const outsiderUserId = randomUUID(); // Only Wedding 2 (Org B)

  let adminToken: string;
  let coupleToken: string;
  let guest1Token: string;
  let guest2Token: string;
  let outsiderToken: string;

  beforeAll(async () => {
    const app = createApp({ db });
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind test server');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  beforeEach(() => {
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    store.users.push(
      {
        id: orgAdminUserId,
        email: 'admin@royalweddings.in',
        fullName: 'Riya Kapoor (Planner)',
        mobileCountryCode: '+91',
        mobileNumber: '9800000001',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
      },
      {
        id: coupleUserId,
        email: 'couple@mehra.in',
        fullName: 'Aanya & Kabir',
        mobileCountryCode: '+91',
        mobileNumber: '9800000002',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
      },
      {
        id: guest1UserId,
        email: 'guest1@example.com',
        fullName: 'Vikram Seth',
        mobileCountryCode: '+91',
        mobileNumber: '9800000003',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
      },
      {
        id: guest2UserId,
        email: 'guest2@example.com',
        fullName: 'Meera Nair',
        mobileCountryCode: '+91',
        mobileNumber: '9800000004',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
      },
      {
        id: outsiderUserId,
        email: 'outsider@otherorg.in',
        fullName: 'Outsider Guest',
        mobileCountryCode: '+91',
        mobileNumber: '9800000005',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
      },
    );

    store.organisations.push(
      {
        id: orgAId,
        name: 'Royal Udaipur Celebrations',
        slug: 'royal-udaipur',
        status: 'ACTIVE',
        gatewayAccountId: 'acc_org_default_1',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
      },
      {
        id: orgBId,
        name: 'Deccan Heritage Events',
        slug: 'deccan-heritage',
        status: 'ACTIVE',
        gatewayAccountId: 'acc_org_other_2',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
      },
    );

    store.organisationMembers.push({
      id: randomUUID(),
      organisationId: orgAId,
      userId: orgAdminUserId,
      role: 'ORG_ADMIN',
      status: 'ACTIVE',
      deletedAt: null,
    });

    store.events.push(
      {
        id: event1Id,
        organisationId: orgAId,
        slug: 'aanya-kabir-2026',
        title: 'Aanya & Kabir Royal Sangeet & Wedding',
        coupleNames: 'Aanya & Kabir',
        weddingDate: new Date('2026-12-18T12:00:00.000Z'),
        venueName: 'City Palace',
        venueCity: 'Udaipur',
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        coupleBeneficiaryAccountId: 'acc_couple_beneficiary_1',
        platformFeeBps: 200, // 2%
        deletedAt: null,
      },
      {
        id: event2Id,
        organisationId: orgBId,
        slug: 'other-wedding-2026',
        title: 'Other Tenant Wedding',
        coupleNames: 'Zara & Rohan',
        weddingDate: new Date('2026-12-20T12:00:00.000Z'),
        venueName: 'Taj Falaknuma',
        venueCity: 'Hyderabad',
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        coupleBeneficiaryAccountId: 'acc_couple_other_2',
        platformFeeBps: 200,
        deletedAt: null,
      },
    );

    store.eventGuests.push(
      {
        id: randomUUID(),
        organisationId: orgAId,
        eventId: event1Id,
        userId: guest1UserId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'BOTH',
        status: 'ACTIVE',
        deletedAt: null,
      },
      {
        id: randomUUID(),
        organisationId: orgAId,
        eventId: event1Id,
        userId: guest2UserId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'BRIDE',
        status: 'ACTIVE',
        deletedAt: null,
      },
      {
        id: randomUUID(),
        organisationId: orgBId,
        eventId: event2Id,
        userId: outsiderUserId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        status: 'ACTIVE',
        deletedAt: null,
      },
    );

    adminToken = signAccessToken({ userId: orgAdminUserId, globalRole: 'USER' });
    coupleToken = signAccessToken({ userId: coupleUserId, globalRole: 'USER' });
    guest1Token = signAccessToken({ userId: guest1UserId, globalRole: 'USER' });
    guest2Token = signAccessToken({ userId: guest2UserId, globalRole: 'USER' });
    outsiderToken = signAccessToken({ userId: outsiderUserId, globalRole: 'USER' });
  });

  async function assignCoupleToEvent1(): Promise<void> {
    const res = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}/couple-members`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: 'Aanya & Kabir',
        email: 'couple@mehra.in',
      }),
    });
    expect(res.status).toBe(201);
  }

  it('enforces Couple CRUD, publish/visibility rules, integer paise validation, and cross-event isolation', async () => {
    await assignCoupleToEvent1();

    // Regular guest cannot create gift goals
    const forbiddenCreate = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${guest1Token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Unauthorized Goal',
        targetAmountPaise: 100000,
      }),
    });
    expect(forbiddenCreate.status).toBe(403);

    // Non-integer paise rejected cleanly
    const floatPaiseRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Float Test Goal',
        targetAmountPaise: 50000.75,
      }),
    });
    expect(floatPaiseRes.status).toBe(400);

    // Couple creates: 1 published PUBLIC goal + 1 PRIVATE goal + 1 DRAFT goal
    const pubGoalRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Switzerland Alpine Honeymoon',
        description: 'Scenic trains across Zermatt and Lucerne.',
        category: 'Honeymoon',
        coverImageUrl: 'https://images.wedora.in/switzerland.jpg',
        targetAmountPaise: 30_000_000, // ₹3,00,000
        visibility: 'PUBLIC',
        isPublished: true,
      }),
    });
    expect(pubGoalRes.status).toBe(201);
    const pubGoalBody = (await pubGoalRes.json()) as { data: { id: string } };

    await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Private Home Downpayment',
        targetAmountPaise: 100_000_000,
        visibility: 'PRIVATE',
        isPublished: true,
      }),
    });

    const draftRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Japan Cherry Blossom Trip',
        targetAmountPaise: 20_000_000,
        visibility: 'PUBLIC',
        isPublished: false,
      }),
    });
    const draftBody = (await draftRes.json()) as { data: { id: string } };

    // Couple sees all 3 goals
    const coupleList = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      headers: { Authorization: `Bearer ${coupleToken}` },
    });
    const coupleListJson = (await coupleList.json()) as {
      data: { goals: Array<{ id: string }> };
    };
    expect(coupleListJson.data.goals).toHaveLength(3);

    // Guest 1 sees ONLY published PUBLIC goals (1 goal)
    const guestList = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      headers: { Authorization: `Bearer ${guest1Token}` },
    });
    const guestListJson = (await guestList.json()) as {
      data: { goals: Array<{ id: string; title: string }> };
    };
    expect(guestListJson.data.goals).toHaveLength(1);
    expect(guestListJson.data.goals[0].id).toBe(pubGoalBody.data.id);

    // Outsider from Org B / Wedding 2 is blocked (403)
    const outsiderRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      headers: { Authorization: `Bearer ${outsiderToken}` },
    });
    expect(outsiderRes.status).toBe(403);

    // Publish draft goal -> Guest 1 now sees 2 goals
    const publishDraft = await fetch(
      `${baseUrl}/api/v1/gift-goals/${event1Id}/${draftBody.data.id}/publish`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${coupleToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isPublished: true, visibility: 'PUBLIC' }),
      },
    );
    expect(publishDraft.status).toBe(200);

    const guestListAfter = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      headers: { Authorization: `Bearer ${guest1Token}` },
    });
    const guestListAfterJson = (await guestListAfter.json()) as {
      data: { goals: Array<{ id: string }> };
    };
    expect(guestListAfterJson.data.goals).toHaveLength(2);
  });

  it('enforces idempotent order creation and NEVER marks frontend-only responses as CAPTURED without a signed webhook', async () => {
    await assignCoupleToEvent1();

    const goalRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'First Home Espresso Bar',
        targetAmountPaise: 5_000_000, // ₹50,000
        visibility: 'PUBLIC',
        isPublished: true,
      }),
    });
    const goal = ((await goalRes.json()) as { data: { id: string } }).data;

    // Missing Idempotency-Key fails
    const noKeyRes = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/initiate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          giftGoalId: goal.id,
          amountPaise: 500_000,
        }),
      },
    );
    expect(noKeyRes.status).toBe(400);

    const idemKey = `idem-${randomUUID()}`;
    const initRes1 = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/initiate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          giftGoalId: goal.id,
          amountPaise: 500_000, // ₹5,000
          message: 'Many congratulations!',
        }),
      },
    );
    expect(initRes1.status).toBe(201);
    const order1 = (
      (await initRes1.json()) as {
        data: {
          reusedFromIdempotency: boolean;
          checkout: { orderId: string; amountPaise: number; beneficiaryAccountId: string };
          contribution: {
            contributionId: string;
            grossAmountPaise: number;
            platformFeePaise: number;
            netBeneficiaryPaise: number;
            status: string;
          };
        };
      }
    ).data;

    expect(order1.reusedFromIdempotency).toBe(false);
    expect(order1.checkout.beneficiaryAccountId).toBe('acc_couple_beneficiary_1');
    expect(order1.contribution.grossAmountPaise).toBe(500_000);
    expect(order1.contribution.platformFeePaise).toBe(10_000); // 2% of 500,000 paise
    expect(order1.contribution.netBeneficiaryPaise).toBe(490_000);
    expect(order1.contribution.status).toBe('PENDING');

    // Same Idempotency-Key returns same order without creating a duplicate row
    const initRes2 = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/initiate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          giftGoalId: goal.id,
          amountPaise: 500_000,
          message: 'Many congratulations!',
        }),
      },
    );
    expect(initRes2.status).toBe(200);
    const order2 = ((await initRes2.json()) as typeof initRes1 & { data: typeof order1 }).data;
    expect(order2.reusedFromIdempotency).toBe(true);
    expect(order2.checkout.orderId).toBe(order1.checkout.orderId);
    expect(store.contributions).toHaveLength(1);
    expect(store.payments).toHaveLength(1);

    // Same Idempotency-Key with mutated amount rejected (409)
    const conflictRes = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/initiate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': idemKey,
        },
        body: JSON.stringify({
          giftGoalId: goal.id,
          amountPaise: 900_000,
        }),
      },
    );
    expect(conflictRes.status).toBe(409);

    // Forged frontend signature must fail
    const badVerify = await fetch(`${baseUrl}/api/v1/payments/verify`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${guest1Token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contributionId: order1.contribution.contributionId,
        gatewayOrderId: order1.checkout.orderId,
        gatewayPaymentId: 'pay_forged_123',
        gatewaySignature: '0'.repeat(64),
      }),
    });
    expect(badVerify.status).toBe(400);

    // Even a VALID frontend checkout HMAC signature MUST NOT capture funds or credit goal!
    const validPaymentId = 'pay_sbx_verified_1';
    const validSig = signRazorpayCheckout(order1.checkout.orderId, validPaymentId);
    const goodVerify = await fetch(`${baseUrl}/api/v1/payments/verify`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${guest1Token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contributionId: order1.contribution.contributionId,
        gatewayOrderId: order1.checkout.orderId,
        gatewayPaymentId: validPaymentId,
        gatewaySignature: validSig,
      }),
    });
    expect(goodVerify.status).toBe(200);
    const verifiedBody = (
      (await goodVerify.json()) as {
        data: {
          signatureVerified: boolean;
          awaitingWebhookSettlement: boolean;
          contribution: { status: string; receiptNumber: string | null };
        };
      }
    ).data;

    expect(verifiedBody.signatureVerified).toBe(true);
    expect(verifiedBody.awaitingWebhookSettlement).toBe(true);
    expect(verifiedBody.contribution.status).toBe('AUTHORIZED');
    expect(verifiedBody.contribution.receiptNumber).toBeNull();

    // Critical invariants verified in store: goal NOT incremented, no capture ledger entries, receipt unavailable
    expect(store.giftGoals[0].collectedAmountPaise).toBe(0);
    expect(store.paymentLedgerEntries).toHaveLength(0);

    const receiptBeforeWebhook = await fetch(
      `${baseUrl}/api/v1/contributions/${order1.contribution.contributionId}/receipt`,
      { headers: { Authorization: `Bearer ${guest1Token}` } },
    );
    expect(receiptBeforeWebhook.status).toBe(409);
  });

  it('verifies signed webhooks idempotently, issues private digital receipts, blocks goal deletion, and reconciles partial + full refunds', async () => {
    await assignCoupleToEvent1();

    const goalRes = await fetch(`${baseUrl}/api/v1/gift-goals/${event1Id}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${coupleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Kyoto Culinary Experience',
        targetAmountPaise: 500_000, // ₹5,000 exact target
        visibility: 'PUBLIC',
        isPublished: true,
      }),
    });
    const goal = ((await goalRes.json()) as { data: { id: string } }).data;

    const initRes = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/initiate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `idem-${randomUUID()}`,
        },
        body: JSON.stringify({
          giftGoalId: goal.id,
          amountPaise: 500_000,
          message: 'Enjoy Kyoto!',
          isMessagePublic: true,
        }),
      },
    );
    const initiated = (
      (await initRes.json()) as {
        data: {
          checkout: { orderId: string };
          contribution: { contributionId: string };
        };
      }
    ).data;

    const capturePayload = {
      id: 'evt_capture_unique_001',
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_captured_001',
            order_id: initiated.checkout.orderId,
            amount: 500_000,
            fee: 11_800,
            transfer_id: 'trf_route_settled_001',
          },
        },
      },
    };
    const captureRaw = JSON.stringify(capturePayload);

    // Forged webhook must be rejected (401) and MUST NOT block real evt_capture_unique_001 later
    const forgedWebhookRes = await fetch(
      `${baseUrl}/api/v1/payments/webhooks/razorpay`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-razorpay-signature': 'deadbeef'.repeat(8),
        },
        body: captureRaw,
      },
    );
    expect(forgedWebhookRes.status).toBe(401);
    expect(store.giftGoals[0].collectedAmountPaise).toBe(0);

    // Valid signed capture webhook settles contribution atomically
    const validCaptureSig = signRazorpayWebhookRaw(captureRaw);
    const captureRes = await fetch(
      `${baseUrl}/api/v1/payments/webhooks/razorpay`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-razorpay-signature': validCaptureSig,
        },
        body: captureRaw,
      },
    );
    expect(captureRes.status).toBe(200);
    const captureBody = (await captureRes.json()) as {
      data: { duplicate: boolean };
    };
    expect(captureBody.data.duplicate).toBe(false);

    // Replay of SAME gatewayEventId is idempotent and does NOT double-credit
    const replayRes = await fetch(
      `${baseUrl}/api/v1/payments/webhooks/razorpay`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-razorpay-signature': validCaptureSig,
        },
        body: captureRaw,
      },
    );
    expect(replayRes.status).toBe(200);
    const replayBody = (await replayRes.json()) as {
      data: { duplicate: boolean };
    };
    expect(replayBody.data.duplicate).toBe(true);

    // Goal updated exactly once to 500,000 paise (completed) + 4 ledger rows written
    expect(store.giftGoals[0].collectedAmountPaise).toBe(500_000);
    expect(store.giftGoals[0].isCompleted).toBe(true);
    expect(store.paymentLedgerEntries).toHaveLength(4);

    // Exactly one receipt email for the contributor and one gift email for the couple (replay adds none)
    const emailNotifications = store.notifications.filter((n) => n.channel === 'EMAIL');
    expect(emailNotifications.map((n) => n.type).sort()).toEqual([
      'GIFT_CONTRIBUTION',
      'PAYMENT_RECEIPT',
    ]);
    const receiptEmail = emailNotifications.find((n) => n.type === 'PAYMENT_RECEIPT')!;
    const contribution = store.contributions[0];
    expect(receiptEmail.recipientUserId).toBe(contribution.contributorUserId);
    expect(receiptEmail.body).toContain(String(contribution.receiptNumber));
    expect((receiptEmail.dataJson as { actionPath: string }).actionPath).toBe(contribution.receiptUrl);
    const coupleEmail = emailNotifications.find((n) => n.type === 'GIFT_CONTRIBUTION')!;
    expect(coupleEmail.recipientUserId).toBe(coupleUserId);
    expect(coupleEmail.body).toContain('₹5,000');
    expect(store.paymentLedgerEntries.map((l) => l.entryType)).toEqual([
      'GROSS_CAPTURE',
      'GATEWAY_FEE',
      'PLATFORM_FEE',
      'BENEFICIARY_SETTLEMENT',
    ]);

    // Contributor and Couple can read digital receipt; Guest 2 (same wedding) is denied (403)
    const guest1Receipt = await fetch(
      `${baseUrl}/api/v1/contributions/${initiated.contribution.contributionId}/receipt`,
      { headers: { Authorization: `Bearer ${guest1Token}` } },
    );
    expect(guest1Receipt.status).toBe(200);
    const receiptData = (
      (await guest1Receipt.json()) as {
        data: {
          receiptNumber: string;
          grossAmountPaise: number;
          settlementModel: string;
        };
      }
    ).data;
    expect(receiptData.receiptNumber).toMatch(/^WDR-\d{4}-[A-F0-9]{6}$/);
    expect(receiptData.grossAmountPaise).toBe(500_000);
    expect(receiptData.settlementModel).toBe('DIRECT_BENEFICIARY_SPLIT');

    const guest2ReceiptForbidden = await fetch(
      `${baseUrl}/api/v1/contributions/${initiated.contribution.contributionId}/receipt`,
      { headers: { Authorization: `Bearer ${guest2Token}` } },
    );
    expect(guest2ReceiptForbidden.status).toBe(403);

    const htmlReceiptRes = await fetch(
      `${baseUrl}/api/v1/contributions/${initiated.contribution.contributionId}/receipt/html`,
      { headers: { Authorization: `Bearer ${coupleToken}` } },
    );
    expect(htmlReceiptRes.status).toBe(200);
    expect(await htmlReceiptRes.text()).toContain(receiptData.receiptNumber);

    // Deleting a gift goal with settled contributions is blocked (409)
    const deleteBlocked = await fetch(
      `${baseUrl}/api/v1/gift-goals/${event1Id}/${goal.id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${coupleToken}` },
      },
    );
    expect(deleteBlocked.status).toBe(409);

    // Partial refund: Guest cannot initiate refund (403), Couple can
    const guestRefundDenied = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/${initiated.contribution.contributionId}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${guest1Token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amountPaise: 200_000, reason: 'Guest attempt' }),
      },
    );
    expect(guestRefundDenied.status).toBe(403);

    const partialRefundInit = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/${initiated.contribution.contributionId}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${coupleToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ amountPaise: 200_000, reason: 'Partial adjustment' }),
      },
    );
    expect(partialRefundInit.status).toBe(200);
    const partialInitBody = (
      (await partialRefundInit.json()) as {
        data: { gatewayRefundId: string; paymentStatus: string };
      }
    ).data;
    expect(partialInitBody.paymentStatus).toBe('REFUND_PENDING');

    // Before refund webhook settles, goal still shows 500,000 paise
    expect(store.giftGoals[0].collectedAmountPaise).toBe(500_000);

    // Deliver signed refund.processed webhook for 200,000 paise
    const partialRefundRaw = JSON.stringify({
      id: 'evt_refund_partial_001',
      event: 'refund.processed',
      payload: {
        refund: {
          entity: {
            id: partialInitBody.gatewayRefundId,
            payment_id: 'pay_captured_001',
            order_id: initiated.checkout.orderId,
            amount: 200_000,
          },
        },
      },
    });
    const partialWebhookRes = await fetch(
      `${baseUrl}/api/v1/payments/webhooks/razorpay`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-razorpay-signature': signRazorpayWebhookRaw(partialRefundRaw),
        },
        body: partialRefundRaw,
      },
    );
    expect(partialWebhookRes.status).toBe(200);
    expect(store.contributions[0].status).toBe('PARTIALLY_REFUNDED');
    expect(store.contributions[0].refundedAmountPaise).toBe(200_000);
    expect(store.giftGoals[0].collectedAmountPaise).toBe(300_000);
    expect(store.giftGoals[0].isCompleted).toBe(false);

    // Remaining refund (300,000 paise) -> REFUNDED
    const fullRefundInit = await fetch(
      `${baseUrl}/api/v1/contributions/${event1Id}/${initiated.contribution.contributionId}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${coupleToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: 'Remainder refund' }),
      },
    );
    expect(fullRefundInit.status).toBe(200);
    const fullInitBody = (
      (await fullRefundInit.json()) as { data: { gatewayRefundId: string } }
    ).data;

    const fullRefundRaw = JSON.stringify({
      id: 'evt_refund_full_002',
      event: 'refund.processed',
      payload: {
        refund: {
          entity: {
            id: fullInitBody.gatewayRefundId,
            payment_id: 'pay_captured_001',
            order_id: initiated.checkout.orderId,
            amount: 300_000,
          },
        },
      },
    });
    const fullWebhookRes = await fetch(
      `${baseUrl}/api/v1/payments/webhooks/razorpay`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-razorpay-signature': signRazorpayWebhookRaw(fullRefundRaw),
        },
        body: fullRefundRaw,
      },
    );
    expect(fullWebhookRes.status).toBe(200);
    expect(store.contributions[0].status).toBe('REFUNDED');
    expect(store.payments[0].status).toBe('REFUNDED');
    expect(store.giftGoals[0].collectedAmountPaise).toBe(0);
    expect(
      store.paymentLedgerEntries.filter((l) => l.entryType === 'REFUND_DEBIT'),
    ).toHaveLength(2);
  });
});
