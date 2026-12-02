import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import type { OtpDispatchPayload } from '../src/services/otp.service';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

describe('QR Invitations, Mobile OTP Auth & Multi-Event Guest Registration', () => {
  const { db, store } = createInMemoryPrisma();
  const capturedOtps: OtpDispatchPayload[] = [];
  let server: http.Server;
  let baseUrl: string;

  const orgAId = randomUUID();
  const orgBId = randomUUID();

  const orgAOwnerId = randomUUID();
  const orgAAssignedMgrId = randomUUID();
  const orgAUnassignedMgrId = randomUUID();
  const orgBOwnerId = randomUUID();

  const eventAId = randomUUID();
  const eventADraftId = randomUUID();
  const eventBId = randomUUID();
  const eventCUnjoinedId = randomUUID();

  let orgAOwnerToken: string;
  let orgAAssignedMgrToken: string;
  let orgAUnassignedMgrToken: string;
  let orgBOwnerToken: string;

  beforeAll(async () => {
    const app = createApp({
      db,
      otpSender: async (payload) => {
        capturedOtps.push(payload);
      },
    });
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Invalid server address');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  beforeEach(() => {
    capturedOtps.length = 0;
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    store.users.push(
      {
        id: orgAOwnerId,
        email: 'owner.a@wedora.in',
        fullName: 'Owner A',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000101',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAAssignedMgrId,
        email: 'mgr.assigned@wedora.in',
        fullName: 'Assigned Mgr',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000102',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAUnassignedMgrId,
        email: 'mgr.unassigned@wedora.in',
        fullName: 'Unassigned Mgr',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000103',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBOwnerId,
        email: 'owner.b@wedora.in',
        fullName: 'Owner B',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000104',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.organisations.push(
      {
        id: orgAId,
        name: 'Royal Marigold Weddings',
        slug: 'royal-marigold',
        status: 'ACTIVE',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBId,
        name: 'Jaipur Palace Planners',
        slug: 'jaipur-palace',
        status: 'ACTIVE',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.organisationMembers.push(
      {
        id: randomUUID(),
        organisationId: orgAId,
        userId: orgAOwnerId,
        role: 'ORG_OWNER',
        status: 'ACTIVE',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: randomUUID(),
        organisationId: orgAId,
        userId: orgAAssignedMgrId,
        role: 'EVENT_MANAGER',
        status: 'ACTIVE',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: randomUUID(),
        organisationId: orgAId,
        userId: orgAUnassignedMgrId,
        role: 'EVENT_MANAGER',
        status: 'ACTIVE',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: randomUUID(),
        organisationId: orgBId,
        userId: orgBOwnerId,
        role: 'ORG_OWNER',
        status: 'ACTIVE',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.events.push(
      {
        id: eventAId,
        organisationId: orgAId,
        slug: 'ananya-kabir-udaipur',
        title: 'Ananya & Kabir Udaipur Wedding',
        coupleNames: 'Ananya & Kabir',
        brideName: 'Ananya',
        groomName: 'Kabir',
        weddingDate: new Date('2026-12-18T00:00:00.000Z'),
        venueName: 'City Palace',
        venueCity: 'Udaipur',
        coverImageUrl: null,
        storyText: 'Welcome to our royal celebration.',
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: eventADraftId,
        organisationId: orgAId,
        slug: 'draft-wedding',
        title: 'Draft Wedding',
        coupleNames: 'A & B',
        weddingDate: new Date('2026-12-28T00:00:00.000Z'),
        status: 'DRAFT',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: eventBId,
        organisationId: orgBId,
        slug: 'tara-vikram-jaipur',
        title: 'Tara & Vikram Jaipur Wedding',
        coupleNames: 'Tara & Vikram',
        brideName: 'Tara',
        groomName: 'Vikram',
        weddingDate: new Date('2026-12-22T00:00:00.000Z'),
        venueName: 'Rambagh Palace',
        venueCity: 'Jaipur',
        coverImageUrl: null,
        storyText: null,
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: eventCUnjoinedId,
        organisationId: orgBId,
        slug: 'private-event-c',
        title: 'Private Event C',
        coupleNames: 'Rhea & Arjun',
        weddingDate: new Date('2026-12-30T00:00:00.000Z'),
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.eventMembers.push({
      id: randomUUID(),
      organisationId: orgAId,
      eventId: eventAId,
      userId: orgAAssignedMgrId,
      role: 'EVENT_MANAGER',
      assignedByUserId: orgAOwnerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    orgAOwnerToken = signAccessToken({ userId: orgAOwnerId, globalRole: 'USER' });
    orgAAssignedMgrToken = signAccessToken({ userId: orgAAssignedMgrId, globalRole: 'USER' });
    orgAUnassignedMgrToken = signAccessToken({ userId: orgAUnassignedMgrId, globalRole: 'USER' });
    orgBOwnerToken = signAccessToken({ userId: orgBOwnerId, globalRole: 'USER' });
  });

  it('generates cryptographic QR invitations, enforces event/tenant ops RBAC, and supports PNG download, expiry, and revocation', async () => {
    // Unassigned event manager and Org B owner CANNOT create invitations for Event A
    const unassignedCreate = await fetch(`${baseUrl}/api/v1/events/${eventAId}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAUnassignedMgrToken}`,
      },
      body: JSON.stringify({ label: 'Blocked Standee' }),
    });
    expect(unassignedCreate.status).toBe(403);

    const crossOrgCreate = await fetch(`${baseUrl}/api/v1/events/${eventAId}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgBOwnerToken}`,
      },
      body: JSON.stringify({ label: 'Cross-Tenant Attempt' }),
    });
    expect(crossOrgCreate.status).toBe(403);

    // Assigned Event Manager CAN create QR invitation
    const createRes = await fetch(`${baseUrl}/api/v1/events/${eventAId}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAAssignedMgrToken}`,
      },
      body: JSON.stringify({
        label: 'Main Sangeet QR',
        maxUses: 100,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      data: { id: string; token: string; qrSvg: string; joinUrl: string };
    };
    expect(created.data.token.length).toBeGreaterThanOrEqual(40);
    expect(created.data.qrSvg).toContain('<svg');
    expect(created.data.joinUrl).toContain(`/join/${created.data.token}`);

    // QR PNG download returns real image/png buffer
    const pngRes = await fetch(
      `${baseUrl}/api/v1/events/${eventAId}/invitations/${created.data.id}/qr`,
      { headers: { Authorization: `Bearer ${orgAOwnerToken}` } },
    );
    expect(pngRes.status).toBe(200);
    expect(pngRes.headers.get('content-type')).toBe('image/png');

    // Public preview works while active & PUBLISHED
    const previewRes = await fetch(
      `${baseUrl}/api/v1/invitations/${created.data.token}/preview`,
    );
    expect(previewRes.status).toBe(200);
    const previewJson = (await previewRes.json()) as {
      data: { coupleNames: string; organisationName: string };
    };
    expect(previewJson.data.coupleNames).toBe('Ananya & Kabir');

    // Org B cannot revoke Org A's invitation
    const crossRevoke = await fetch(
      `${baseUrl}/api/v1/events/${eventAId}/invitations/${created.data.id}/revoke`,
      { method: 'PATCH', headers: { Authorization: `Bearer ${orgBOwnerToken}` } },
    );
    expect(crossRevoke.status).toBe(403);

    // Revoking immediately blocks preview with 410 INVITATION_REVOKED
    const revokeRes = await fetch(
      `${baseUrl}/api/v1/events/${eventAId}/invitations/${created.data.id}/revoke`,
      { method: 'PATCH', headers: { Authorization: `Bearer ${orgAAssignedMgrToken}` } },
    );
    expect(revokeRes.status).toBe(200);

    const revokedPreview = await fetch(
      `${baseUrl}/api/v1/invitations/${created.data.token}/preview`,
    );
    expect(revokedPreview.status).toBe(410);
    expect(((await revokedPreview.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_REVOKED',
    );

    // Expired invitation returns 410 INVITATION_EXPIRED
    store.eventInvitations.push({
      id: randomUUID(),
      organisationId: orgAId,
      eventId: eventAId,
      token: 'expired_token_1234567890abcdef',
      label: 'Expired Invite',
      isActive: true,
      maxUses: null,
      usesCount: 0,
      expiresAt: new Date(Date.now() - 60_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const expiredPreview = await fetch(
      `${baseUrl}/api/v1/invitations/expired_token_1234567890abcdef/preview`,
    );
    expect(expiredPreview.status).toBe(410);
    expect(((await expiredPreview.json()) as { error: { code: string } }).error.code).toBe(
      'INVITATION_EXPIRED',
    );

    // DRAFT event blocks guest preview/join with 403 EVENT_NOT_ACCEPTING_GUESTS
    store.eventInvitations.push({
      id: randomUUID(),
      organisationId: orgAId,
      eventId: eventADraftId,
      token: 'draft_event_token_1234567890ab',
      label: 'Draft Invite',
      isActive: true,
      maxUses: null,
      usesCount: 0,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const draftPreview = await fetch(
      `${baseUrl}/api/v1/invitations/draft_event_token_1234567890ab/preview`,
    );
    expect(draftPreview.status).toBe(403);
  });

  it('authenticates guests via hashed mobile OTP with cooldown, max-attempt lockout, and replay protection', async () => {
    const reqRes = await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500001',
        purpose: 'ONBOARDING',
      }),
    });
    expect(reqRes.status).toBe(200);
    const reqJson = (await reqRes.json()) as {
      data: { challengeId: string; maskedMobile: string; otp?: string };
    };
    expect(reqJson.data.maskedMobile).toBe('+91 XXXXXX0001');
    expect(reqJson.data.otp).toBeUndefined();
    expect(capturedOtps).toHaveLength(1);
    const realOtp = capturedOtps[0].otp;

    // Stored OTP in DB MUST be hashed, never plaintext
    expect(store.otpChallenges[0].otpHash).not.toBe(realOtp);

    // Immediate second request triggers 30s cooldown rate limit (429)
    const cooldownRes = await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500001',
        purpose: 'ONBOARDING',
      }),
    });
    expect(cooldownRes.status).toBe(429);

    // 5 wrong attempts lock out the challenge
    const wrongCode = realOtp === '000000' ? '999999' : '000000';
    for (let i = 0; i < 5; i++) {
      const wrongRes = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobileCountryCode: '+91',
          mobileNumber: '9876500001',
          otp: wrongCode,
          purpose: 'ONBOARDING',
        }),
      });
      expect(wrongRes.status).toBe(401);
    }

    const lockedRes = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500001',
        otp: realOtp,
        purpose: 'ONBOARDING',
      }),
    });
    expect(lockedRes.status).toBe(429);

    // Fresh mobile OTP succeeds and cannot be replayed twice
    const req2 = await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500002',
        purpose: 'ONBOARDING',
      }),
    });
    expect(req2.status).toBe(200);
    const otp2 = capturedOtps[1].otp;

    const verifyOk = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500002',
        otp: otp2,
        purpose: 'ONBOARDING',
      }),
    });
    expect(verifyOk.status).toBe(200);
    const verifiedJson = (await verifyOk.json()) as {
      data: { accessToken: string; isNewUser: boolean };
    };
    expect(verifiedJson.data.isNewUser).toBe(true);
    expect(verifiedJson.data.accessToken).toBeTruthy();

    // Replay of same OTP fails
    const replayRes = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9876500002',
        otp: otp2,
        purpose: 'ONBOARDING',
      }),
    });
    expect(replayRes.status).toBe(401);
  });

  it('allows a guest to join multiple events with separate consent, enforces 18+ age check & maxUses, and blocks unrelated event access', async () => {
    // Create QR invitation for Wedding A (maxUses: 1) and Wedding B
    const invARes = await fetch(`${baseUrl}/api/v1/events/${eventAId}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAOwnerToken}`,
      },
      body: JSON.stringify({ label: 'VIP Single Use', maxUses: 1 }),
    });
    const invAToken = ((await invARes.json()) as { data: { token: string } }).data.token;

    const invBRes = await fetch(`${baseUrl}/api/v1/events/${eventBId}/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgBOwnerToken}`,
      },
      body: JSON.stringify({ label: 'Jaipur Welcome QR' }),
    });
    const invBToken = ((await invBRes.json()) as { data: { token: string } }).data.token;

    // Guest 1 authenticates via OTP
    await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9811122233',
        purpose: 'ONBOARDING',
      }),
    });
    const guest1Otp = capturedOtps[0].otp;
    const guest1Auth = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9811122233',
        otp: guest1Otp,
        purpose: 'ONBOARDING',
      }),
    });
    const guest1Token = ((await guest1Auth.json()) as { data: { accessToken: string } }).data
      .accessToken;
    const guest1Headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${guest1Token}`,
    };

    // Attempting to join with matchmakingOptIn: true and ageVerified18Plus: false MUST FAIL (400)
    const underageReject = await fetch(`${baseUrl}/api/v1/invitations/${invAToken}/join`, {
      method: 'POST',
      headers: guest1Headers,
      body: JSON.stringify({
        fullName: 'Riya Sharma',
        rsvpStatus: 'JOINED',
        guestSide: 'BRIDE',
        matchmakingOptIn: true,
        ageVerified18Plus: false,
        dpdpConsentAccepted: true,
      }),
    });
    expect(underageReject.status).toBe(400);

    // Guest 1 joins Wedding A (Opted IN to matchmaking, Bride side)
    const joinARes = await fetch(`${baseUrl}/api/v1/invitations/${invAToken}/join`, {
      method: 'POST',
      headers: guest1Headers,
      body: JSON.stringify({
        fullName: 'Riya Sharma',
        rsvpStatus: 'JOINED',
        guestSide: 'BRIDE',
        matchmakingOptIn: true,
        ageVerified18Plus: true,
        dpdpConsentAccepted: true,
      }),
    });
    expect(joinARes.status).toBe(201);

    // Guest 2 tries same maxUses:1 invitation -> 410 INVITATION_LIMIT_REACHED
    await fetch(`${baseUrl}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9811122244',
        purpose: 'ONBOARDING',
      }),
    });
    const guest2Auth = await fetch(`${baseUrl}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobileCountryCode: '+91',
        mobileNumber: '9811122244',
        otp: capturedOtps[1].otp,
        purpose: 'ONBOARDING',
      }),
    });
    const guest2Token = ((await guest2Auth.json()) as { data: { accessToken: string } }).data
      .accessToken;
    const guest2Join = await fetch(`${baseUrl}/api/v1/invitations/${invAToken}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${guest2Token}`,
      },
      body: JSON.stringify({
        fullName: 'Arjun Verma',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        matchmakingOptIn: false,
        ageVerified18Plus: false,
        dpdpConsentAccepted: true,
      }),
    });
    expect(guest2Join.status).toBe(410);

    // Guest 1 ALSO joins Wedding B (Opted OUT of matchmaking, Groom side)
    const joinBRes = await fetch(`${baseUrl}/api/v1/invitations/${invBToken}/join`, {
      method: 'POST',
      headers: guest1Headers,
      body: JSON.stringify({
        fullName: 'Riya Sharma',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        matchmakingOptIn: false,
        ageVerified18Plus: false,
        dpdpConsentAccepted: true,
      }),
    });
    expect(joinBRes.status).toBe(201);

    // Verify independent per-event memberships
    const listEventsRes = await fetch(`${baseUrl}/api/v1/guests/events`, {
      headers: guest1Headers,
    });
    expect(listEventsRes.status).toBe(200);
    const listEvents = (await listEventsRes.json()) as {
      data: Array<{
        eventId: string;
        guestSide: string;
        matchmakingOptIn: boolean;
      }>;
    };
    expect(listEvents.data).toHaveLength(2);
    const memA = listEvents.data.find((e) => e.eventId === eventAId);
    const memB = listEvents.data.find((e) => e.eventId === eventBId);
    expect(memA?.guestSide).toBe('BRIDE');
    expect(memA?.matchmakingOptIn).toBe(true);
    expect(memB?.guestSide).toBe('GROOM');
    expect(memB?.matchmakingOptIn).toBe(false);

    // Updating consent on Wedding A does NOT affect Wedding B
    const patchARes = await fetch(`${baseUrl}/api/v1/guests/events/${eventAId}/membership`, {
      method: 'PATCH',
      headers: guest1Headers,
      body: JSON.stringify({ matchmakingOptIn: false }),
    });
    expect(patchARes.status).toBe(200);

    const checkB = await fetch(`${baseUrl}/api/v1/guests/events/${eventBId}`, {
      headers: guest1Headers,
    });
    expect(checkB.status).toBe(200);
    expect(((await checkB.json()) as { data: { guestSide: string } }).data.guestSide).toBe(
      'GROOM',
    );

    // Guest 1 CANNOT access unrelated Wedding C (never joined)
    const unrelatedGet = await fetch(`${baseUrl}/api/v1/guests/events/${eventCUnjoinedId}`, {
      headers: guest1Headers,
    });
    expect(unrelatedGet.status).toBe(403);

    const unrelatedPatch = await fetch(
      `${baseUrl}/api/v1/guests/events/${eventCUnjoinedId}/membership`,
      {
        method: 'PATCH',
        headers: guest1Headers,
        body: JSON.stringify({ rsvpStatus: 'DECLINED' }),
      },
    );
    expect(unrelatedPatch.status).toBe(403);

    // Suspended EventGuest loses access to Wedding A immediately
    const guestARecord = store.eventGuests.find((g) => g.eventId === eventAId);
    if (guestARecord) guestARecord.status = 'SUSPENDED';

    const suspendedGet = await fetch(`${baseUrl}/api/v1/guests/events/${eventAId}`, {
      headers: guest1Headers,
    });
    expect(suspendedGet.status).toBe(403);
  });
});
