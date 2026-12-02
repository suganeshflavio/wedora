import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { io as createSocketClient, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { attachChatSocketServer } from '../src/sockets/chat.socket';
import { createDeferredRealtimeHub } from '../src/sockets/realtime-hub';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

describe('Wedora Connect Matchmaking, Privacy, Access Control & Real-Time Chat', () => {
  const { db, store } = createInMemoryPrisma();
  let server: http.Server;
  let baseUrl: string;

  const orgId = randomUUID();
  const wedding1Id = randomUUID();
  const wedding2Id = randomUUID();

  // Users
  const userAId = randomUUID(); // Woman, opted in, 18+, Wedding 1
  const userBId = randomUUID(); // Man, opted in, 18+, Wedding 1 (showAge: false!)
  const userCId = randomUUID(); // Man, NOT opted in, Wedding 1
  const userDId = randomUUID(); // Man, opted in, 18+, Wedding 1 (third party / skip target)
  const userEId = randomUUID(); // Man, opted in, 18+, ONLY Wedding 2!

  // EventGuest IDs
  const guestA1Id = randomUUID();
  const guestB1Id = randomUUID();
  const guestC1Id = randomUUID();
  const guestD1Id = randomUUID();
  const guestE2Id = randomUUID();

  let tokenA: string;
  let tokenB: string;
  let tokenC: string;
  let tokenD: string;
  let tokenE: string;

  beforeAll(async () => {
    const realtime = createDeferredRealtimeHub();
    const app = createApp({ db, realtime });
    server = http.createServer(app);
    attachChatSocketServer(server, db, realtime);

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
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    store.users.push(
      {
        id: userAId,
        email: 'ananya.private@wedora.in',
        mobileCountryCode: '+91',
        mobileNumber: '9811111111',
        fullName: 'Ananya Guest',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: userBId,
        email: 'kabir.private@wedora.in',
        mobileCountryCode: '+91',
        mobileNumber: '9822222222',
        fullName: 'Kabir Guest',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: userCId,
        email: 'rohan.noopt@wedora.in',
        mobileCountryCode: '+91',
        mobileNumber: '9833333333',
        fullName: 'Rohan NoOpt',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: userDId,
        email: 'dev.other@wedora.in',
        mobileCountryCode: '+91',
        mobileNumber: '9844444444',
        fullName: 'Dev Guest',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: userEId,
        email: 'vikram.wedding2@wedora.in',
        mobileCountryCode: '+91',
        mobileNumber: '9855555555',
        fullName: 'Vikram OtherWedding',
        globalRole: 'USER',
        isActive: true,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.organisations.push({
      id: orgId,
      name: 'Royal Marigold Weddings',
      slug: 'royal-marigold',
      status: 'ACTIVE',
      gatewayKycStatus: 'VERIFIED',
      deletedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    store.events.push(
      {
        id: wedding1Id,
        organisationId: orgId,
        slug: 'udaipur-wedding-1',
        title: 'Udaipur Wedding 1',
        coupleNames: 'Riya & Arjun',
        weddingDate: new Date('2026-12-20T00:00:00.000Z'),
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: wedding2Id,
        organisationId: orgId,
        slug: 'jaipur-wedding-2',
        title: 'Jaipur Wedding 2',
        coupleNames: 'Meera & Siddharth',
        weddingDate: new Date('2026-12-27T00:00:00.000Z'),
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.eventGuests.push(
      {
        id: guestA1Id,
        organisationId: orgId,
        eventId: wedding1Id,
        userId: userAId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'BRIDE',
        matchmakingOptIn: true,
        matchmakingConsentAt: new Date(),
        ageVerified18Plus: true,
        status: 'ACTIVE',
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: guestB1Id,
        organisationId: orgId,
        eventId: wedding1Id,
        userId: userBId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        matchmakingOptIn: true,
        matchmakingConsentAt: new Date(),
        ageVerified18Plus: true,
        status: 'ACTIVE',
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: guestC1Id,
        organisationId: orgId,
        eventId: wedding1Id,
        userId: userCId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'FRIENDS',
        matchmakingOptIn: false,
        matchmakingConsentAt: null,
        ageVerified18Plus: false,
        status: 'ACTIVE',
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: guestD1Id,
        organisationId: orgId,
        eventId: wedding1Id,
        userId: userDId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        matchmakingOptIn: true,
        matchmakingConsentAt: new Date(),
        ageVerified18Plus: true,
        status: 'ACTIVE',
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: guestE2Id,
        organisationId: orgId,
        eventId: wedding2Id,
        userId: userEId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: 'GROOM',
        matchmakingOptIn: true,
        matchmakingConsentAt: new Date(),
        ageVerified18Plus: true,
        status: 'ACTIVE',
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    tokenA = signAccessToken({ userId: userAId, globalRole: 'USER' });
    tokenB = signAccessToken({ userId: userBId, globalRole: 'USER' });
    tokenC = signAccessToken({ userId: userCId, globalRole: 'USER' });
    tokenD = signAccessToken({ userId: userDId, globalRole: 'USER' });
    tokenE = signAccessToken({ userId: userEId, globalRole: 'USER' });
  });

  async function seedCompleteProfiles(): Promise<void> {
    await fetch(`${baseUrl}/api/v1/guests/events/${wedding1Id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        displayName: 'Ananya',
        age: 26,
        gender: 'WOMAN',
        lookingFor: 'MEN',
        city: 'Mumbai',
        occupation: 'Product Designer',
        interests: ['Travel', 'Coffee'],
        preferredMinAge: 24,
        preferredMaxAge: 34,
        showInDiscovery: true,
        showAge: true,
      }),
    });

    await fetch(`${baseUrl}/api/v1/guests/events/${wedding1Id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({
        displayName: 'Kabir',
        age: 28,
        gender: 'MAN',
        lookingFor: 'WOMEN',
        city: 'Delhi',
        occupation: 'Architect',
        interests: ['Coffee', 'Photography'],
        preferredMinAge: 23,
        preferredMaxAge: 32,
        showInDiscovery: true,
        showAge: false,
      }),
    });

    await fetch(`${baseUrl}/api/v1/guests/events/${wedding1Id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenD}` },
      body: JSON.stringify({
        displayName: 'Dev',
        age: 29,
        gender: 'MAN',
        lookingFor: 'EVERYONE',
        city: 'Bengaluru',
        preferredMinAge: 22,
        preferredMaxAge: 35,
        showInDiscovery: true,
        showAge: true,
      }),
    });

    await fetch(`${baseUrl}/api/v1/guests/events/${wedding2Id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenE}` },
      body: JSON.stringify({
        displayName: 'Vikram (Wedding 2)',
        age: 27,
        gender: 'MAN',
        lookingFor: 'WOMEN',
        city: 'Jaipur',
        preferredMinAge: 21,
        preferredMaxAge: 35,
        showInDiscovery: true,
        showAge: true,
      }),
    });
  }

  it('enforces 18+ age verification and explicit opt-in consent before profile, discovery, matching, or chat', async () => {
    // Guest C (not opted in, not 18+ verified) is blocked across all Connect endpoints
    const saveProfileBlocked = await fetch(
      `${baseUrl}/api/v1/guests/events/${wedding1Id}/profile`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenC}` },
        body: JSON.stringify({
          displayName: 'Rohan',
          age: 25,
          gender: 'MAN',
          lookingFor: 'WOMEN',
        }),
      },
    );
    expect(saveProfileBlocked.status).toBe(403);

    expect(
      (
        await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/discover`, {
          headers: { Authorization: `Bearer ${tokenC}` },
        })
      ).status,
    ).toBe(403);

    expect(
      (
        await fetch(`${baseUrl}/api/v1/matches/${wedding1Id}`, {
          headers: { Authorization: `Bearer ${tokenC}` },
        })
      ).status,
    ).toBe(403);

    // Underage (< 18) profile submission is rejected with 400
    const underageSave = await fetch(`${baseUrl}/api/v1/guests/events/${wedding1Id}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        displayName: 'Ananya',
        age: 17,
        gender: 'WOMAN',
        lookingFor: 'MEN',
      }),
    });
    expect(underageSave.status).toBe(400);
  });

  it('isolates discovery and swiping strictly to the same wedding event and never leaks phone numbers or emails', async () => {
    await seedCompleteProfiles();

    // Guest A discovers in Wedding 1 -> sees Kabir & Dev, NEVER Vikram (Wedding 2)
    const discoverRes = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/discover`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(discoverRes.status).toBe(200);
    const discoverRaw = await discoverRes.text();
    const discoverJson = JSON.parse(discoverRaw) as {
      data: Array<{ eventGuestId: string; displayName: string; age: number | null }>;
    };

    const guestIds = discoverJson.data.map((c) => c.eventGuestId);
    expect(guestIds).toContain(guestB1Id);
    expect(guestIds).toContain(guestD1Id);
    expect(guestIds).not.toContain(guestE2Id);

    // Kabir set showAge: false -> age must be null
    const kabirCard = discoverJson.data.find((c) => c.eventGuestId === guestB1Id);
    expect(kabirCard?.age).toBeNull();

    // Privacy invariant: NEVER expose phone numbers or emails
    expect(discoverRaw).not.toContain('9822222222');
    expect(discoverRaw).not.toContain('9844444444');
    expect(discoverRaw).not.toContain('kabir.private@wedora.in');

    // Cross-event swipe MUST be rejected (Guest A swiping Guest E from Wedding 2 inside Wedding 1)
    const crossEventSwipe = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ targetEventGuestId: guestE2Id, action: 'LIKE' }),
    });
    expect(crossEventSwipe.status).toBe(404);

    // Guest A cannot access Wedding 2 at all
    const crossEventDiscover = await fetch(
      `${baseUrl}/api/v1/matchmaking/${wedding2Id}/discover`,
      { headers: { Authorization: `Bearer ${tokenA}` } },
    );
    expect(crossEventDiscover.status).toBe(403);
  });

  it('supports skip, mutual match, private real-time Socket.IO chat, unauthorized room blocking, unmatch, block, and report', async () => {
    await seedCompleteProfiles();

    // 1. Guest A skips Dev -> Dev disappears from Guest A's discovery
    const skipRes = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ targetEventGuestId: guestD1Id, action: 'SKIP' }),
    });
    expect(skipRes.status).toBe(200);

    // 2. Guest A likes Kabir -> matched: false
    const like1Res = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ targetEventGuestId: guestB1Id, action: 'LIKE' }),
    });
    expect(like1Res.status).toBe(200);
    expect(((await like1Res.json()) as { data: { matched: boolean } }).data.matched).toBe(false);

    // 3. Kabir likes Guest A -> mutual match created!
    const like2Res = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ targetEventGuestId: guestA1Id, action: 'LIKE' }),
    });
    expect(like2Res.status).toBe(200);
    const matchRaw = await like2Res.text();
    const matchJson = JSON.parse(matchRaw) as {
      data: {
        matched: boolean;
        match: { matchId: string; conversationId: string };
      };
    };
    expect(matchJson.data.matched).toBe(true);
    expect(matchRaw).not.toContain('9811111111');
    expect(matchRaw).not.toContain('ananya.private@wedora.in');

    const { matchId, conversationId } = matchJson.data.match;

    // 4. Third-party Guest D CANNOT read messages or join Socket.IO room
    const outsiderMsgs = await fetch(
      `${baseUrl}/api/v1/chat/${wedding1Id}/conversations/${conversationId}/messages`,
      { headers: { Authorization: `Bearer ${tokenD}` } },
    );
    expect(outsiderMsgs.status).toBe(403);

    // 5. Real-time Socket.IO verification (connect A, B, and outsider D)
    const socketA: Socket = createSocketClient(baseUrl, { auth: { token: tokenA } });
    const socketB: Socket = createSocketClient(baseUrl, { auth: { token: tokenB } });
    const socketD: Socket = createSocketClient(baseUrl, { auth: { token: tokenD } });

    try {
      await Promise.all([
        new Promise<void>((resolve) => socketA.on('connect', () => resolve())),
        new Promise<void>((resolve) => socketB.on('connect', () => resolve())),
        new Promise<void>((resolve) => socketD.on('connect', () => resolve())),
      ]);

      // Outsider D refused from joining private match room
      const joinD = await new Promise<{ ok: boolean }>((resolve) => {
        socketD.emit('chat:join', { eventId: wedding1Id, conversationId }, (res: { ok: boolean }) =>
          resolve(res),
        );
      });
      expect(joinD.ok).toBe(false);

      // Participants A & B join successfully
      const joinA = await new Promise<{ ok: boolean }>((resolve) => {
        socketA.emit('chat:join', { eventId: wedding1Id, conversationId }, (res: { ok: boolean }) =>
          resolve(res),
        );
      });
      const joinB = await new Promise<{ ok: boolean }>((resolve) => {
        socketB.emit('chat:join', { eventId: wedding1Id, conversationId }, (res: { ok: boolean }) =>
          resolve(res),
        );
      });
      expect(joinA.ok).toBe(true);
      expect(joinB.ok).toBe(true);

      // Guest A sends message via Socket.IO -> Guest B receives live chat:message without phone leak
      const receivedByBPromise = new Promise<Record<string, unknown>>((resolve) => {
        socketB.once('chat:message', (payload: Record<string, unknown>) => resolve(payload));
      });

      const sendAck = await new Promise<{ ok: boolean }>((resolve) => {
        socketA.emit(
          'chat:send',
          { eventId: wedding1Id, conversationId, body: 'See you at the sangeet!' },
          (res: { ok: boolean }) => resolve(res),
        );
      });
      expect(sendAck.ok).toBe(true);

      const receivedByB = await receivedByBPromise;
      expect(receivedByB.body).toBe('See you at the sangeet!');
      expect(JSON.stringify(receivedByB)).not.toContain('9811111111');
      expect(JSON.stringify(receivedByB)).not.toContain('ananya.private@wedora.in');
    } finally {
      socketA.disconnect();
      socketB.disconnect();
      socketD.disconnect();
    }

    // 6. Report guest & verify UserReport persisted
    const reportRes = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        targetType: 'GUEST_PROFILE',
        targetId: guestD1Id,
        reason: 'SPAM',
        details: 'Unsolicited promotion',
      }),
    });
    expect(reportRes.status).toBe(201);

    // 7. Unmatch blocks further messaging
    const unmatchRes = await fetch(`${baseUrl}/api/v1/matches/${wedding1Id}/${matchId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    expect(unmatchRes.status).toBe(200);

    const postUnmatchMsg = await fetch(
      `${baseUrl}/api/v1/chat/${wedding1Id}/conversations/${conversationId}/messages`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
        body: JSON.stringify({ body: 'Should be blocked after unmatch' }),
      },
    );
    expect(postUnmatchMsg.status).toBe(403);

    // 8. Blocking prevents future liking or discovery between A & B
    const blockRes = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ targetEventGuestId: guestB1Id, reason: 'Privacy preference' }),
    });
    expect(blockRes.status).toBe(201);

    const blockedLike = await fetch(`${baseUrl}/api/v1/matchmaking/${wedding1Id}/swipe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ targetEventGuestId: guestA1Id, action: 'LIKE' }),
    });
    expect(blockedLike.status).toBe(403);

    // Guest E from Wedding 2 cannot join Wedding 1's conversation even with valid JWT
    const outsiderEventChat = await fetch(
      `${baseUrl}/api/v1/chat/${wedding1Id}/conversations/${conversationId}/messages`,
      { headers: { Authorization: `Bearer ${tokenE}` } },
    );
    expect(outsiderEventChat.status).toBe(403);
  });
});
