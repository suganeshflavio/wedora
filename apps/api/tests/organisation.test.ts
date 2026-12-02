import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

describe('Wedora Organisation Module — RBAC, Events, Staff & Tenant Isolation', () => {
  const { db, store } = createInMemoryPrisma();
  let server: http.Server;
  let baseUrl: string;

  const orgAId = randomUUID();
  const orgBId = randomUUID();
  const planId = randomUUID();

  const orgAOwnerId = randomUUID();
  const orgAAdminId = randomUUID();
  const orgAManagerId = randomUUID();
  const orgBOwnerId = randomUUID();

  const orgAOwnerMemberId = randomUUID();
  const orgAAdminMemberId = randomUUID();
  const orgAManagerMemberId = randomUUID();
  const orgBOwnerMemberId = randomUUID();

  const orgBEventId = randomUUID();

  let orgAOwnerToken: string;
  let orgAAdminToken: string;
  let orgAManagerToken: string;
  let orgBOwnerToken: string;

  beforeAll(async () => {
    const app = createApp({ db });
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
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    store.users.push(
      {
        id: orgAOwnerId,
        email: 'owner.a@wedora.in',
        fullName: 'Aarav Owner',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000001',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAAdminId,
        email: 'admin.a@wedora.in',
        fullName: 'Meera Admin',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000002',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAManagerId,
        email: 'manager.a@wedora.in',
        fullName: 'Rohan Manager',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000003',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBOwnerId,
        email: 'owner.b@wedora.in',
        fullName: 'Vikram OrgB',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9800000004',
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
        legalName: 'Royal Marigold Pvt Ltd',
        gstin: null,
        supportEmail: 'hello@royalmarigold.in',
        supportPhone: '+919800000001',
        logoUrl: null,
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
        legalName: 'Jaipur Palace LLP',
        gstin: null,
        supportEmail: 'hello@jaipurpalace.in',
        supportPhone: '+919800000004',
        logoUrl: null,
        status: 'ACTIVE',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.organisationMembers.push(
      {
        id: orgAOwnerMemberId,
        organisationId: orgAId,
        userId: orgAOwnerId,
        role: 'ORG_OWNER',
        status: 'ACTIVE',
        invitedByUserId: null,
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAAdminMemberId,
        organisationId: orgAId,
        userId: orgAAdminId,
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
        invitedByUserId: orgAOwnerId,
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAManagerMemberId,
        organisationId: orgAId,
        userId: orgAManagerId,
        role: 'EVENT_MANAGER',
        status: 'ACTIVE',
        invitedByUserId: orgAOwnerId,
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBOwnerMemberId,
        organisationId: orgBId,
        userId: orgBOwnerId,
        role: 'ORG_OWNER',
        status: 'ACTIVE',
        invitedByUserId: null,
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.subscriptionPlans.push({
      id: planId,
      code: 'STARTER',
      name: 'Atelier Starter',
      description: 'Starter plan',
      monthlyPricePaise: 999900,
      annualPricePaise: 9999000,
      maxEventsPerYear: 2,
      maxGuestsPerEvent: 400,
      featuresJson: { matchmaking: true, giftGoals: true },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    store.subscriptions.push({
      id: randomUUID(),
      organisationId: orgAId,
      planId,
      status: 'ACTIVE',
      billingCycle: 'ANNUAL',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 86400000),
      cancelAtPeriodEnd: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    store.events.push({
      id: orgBEventId,
      organisationId: orgBId,
      slug: 'org-b-gala',
      title: 'Org B Palace Wedding',
      coupleNames: 'Tara & Dev',
      brideName: 'Tara',
      groomName: 'Dev',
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
    });

    orgAOwnerToken = signAccessToken({ userId: orgAOwnerId, globalRole: 'USER' });
    orgAAdminToken = signAccessToken({ userId: orgAAdminId, globalRole: 'USER' });
    orgAManagerToken = signAccessToken({ userId: orgAManagerId, globalRole: 'USER' });
    orgBOwnerToken = signAccessToken({ userId: orgBOwnerId, globalRole: 'USER' });
  });

  it('enforces organisation profile editing permissions for ORG_OWNER vs ORG_ADMIN vs EVENT_MANAGER', async () => {
    // ORG_OWNER updates legalName + supportEmail
    const ownerRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAOwnerToken}`,
      },
      body: JSON.stringify({
        legalName: 'Royal Marigold Events Pvt Ltd',
        supportEmail: 'concierge@royalmarigold.in',
      }),
    });
    expect(ownerRes.status).toBe(200);
    const ownerJson = (await ownerRes.json()) as {
      data: { legalName: string; supportEmail: string };
    };
    expect(ownerJson.data.legalName).toBe('Royal Marigold Events Pvt Ltd');
    expect(ownerJson.data.supportEmail).toBe('concierge@royalmarigold.in');

    // ORG_ADMIN can update operational supportPhone
    const adminOpsRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAAdminToken}`,
      },
      body: JSON.stringify({ supportPhone: '+91 9820099999' }),
    });
    expect(adminOpsRes.status).toBe(200);

    // ORG_ADMIN CANNOT modify legalName / slug / gstin
    const adminLegalRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAAdminToken}`,
      },
      body: JSON.stringify({ slug: 'hijacked-slug' }),
    });
    expect(adminLegalRes.status).toBe(403);

    // EVENT_MANAGER CANNOT patch profile
    const mgrRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAManagerToken}`,
      },
      body: JSON.stringify({ supportPhone: '+91 9811111111' }),
    });
    expect(mgrRes.status).toBe(403);
  });

  it('enforces staff invitation limits, role updates, invite acceptance, and protects the last owner', async () => {
    // ORG_ADMIN CANNOT invite another ORG_ADMIN
    const adminInviteAdmin = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAAdminToken}`,
      },
      body: JSON.stringify({
        fullName: 'Blocked Admin',
        email: 'blocked.admin@royalmarigold.in',
        role: 'ORG_ADMIN',
      }),
    });
    expect(adminInviteAdmin.status).toBe(403);

    // ORG_ADMIN CAN invite EVENT_MANAGER
    const adminInviteMgr = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/staff`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${orgAAdminToken}`,
      },
      body: JSON.stringify({
        fullName: 'Priya Coordinator',
        email: 'priya@royalmarigold.in',
        role: 'EVENT_MANAGER',
      }),
    });
    expect(adminInviteMgr.status).toBe(201);
    const invitedJson = (await adminInviteMgr.json()) as {
      data: { memberId: string; userId: string; status: string };
    };
    expect(invitedJson.data.status).toBe('INVITED');

    // Invited user accepts their own invitation
    const priyaToken = signAccessToken({ userId: invitedJson.data.userId, globalRole: 'USER' });
    const acceptRes = await fetch(
      `${baseUrl}/api/v1/organisations/invitations/${invitedJson.data.memberId}/accept`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${priyaToken}` },
      },
    );
    expect(acceptRes.status).toBe(200);
    const accepted = (await acceptRes.json()) as { data: { membershipStatus: string } };
    expect(accepted.data.membershipStatus).toBe('ACTIVE');

    // ORG_ADMIN CANNOT modify or remove ORG_OWNER or ORG_ADMIN
    const adminEditOwner = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/staff/${orgAOwnerMemberId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${orgAAdminToken}`,
        },
        body: JSON.stringify({ role: 'EVENT_MANAGER' }),
      },
    );
    expect(adminEditOwner.status).toBe(403);

    // Even ORG_OWNER CANNOT demote or remove the last active ORG_OWNER
    const demoteLastOwner = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/staff/${orgAOwnerMemberId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${orgAOwnerToken}`,
        },
        body: JSON.stringify({ role: 'ORG_ADMIN' }),
      },
    );
    expect(demoteLastOwner.status).toBe(409);

    // ORG_OWNER can promote Priya to ORG_ADMIN
    const promoteRes = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/staff/${invitedJson.data.memberId}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${orgAOwnerToken}`,
        },
        body: JSON.stringify({ role: 'ORG_ADMIN' }),
      },
    );
    expect(promoteRes.status).toBe(200);
  });

  it('supports full wedding event lifecycle, quota check, and scoped event manager assignments', async () => {
    const authOwner = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${orgAOwnerToken}`,
    };

    // 1. Create Event 1 (DRAFT)
    const createRes1 = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events`, {
      method: 'POST',
      headers: authOwner,
      body: JSON.stringify({
        title: 'Ananya & Kabir Sangeet Gala',
        coupleNames: 'Ananya & Kabir',
        weddingDate: '2026-12-18T00:00:00.000Z',
        venueCity: 'Udaipur',
        status: 'DRAFT',
      }),
    });
    expect(createRes1.status).toBe(201);
    const evt1 = (await createRes1.json()) as { data: { id: string; status: string } };
    expect(evt1.data.status).toBe('DRAFT');

    // 2. Create Event 2 (Unassigned to manager)
    const createRes2 = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events`, {
      method: 'POST',
      headers: authOwner,
      body: JSON.stringify({
        title: 'Neha & Arjun Goa Reception',
        coupleNames: 'Neha & Arjun',
        weddingDate: '2026-12-25T00:00:00.000Z',
        venueCity: 'Goa',
        status: 'DRAFT',
      }),
    });
    expect(createRes2.status).toBe(201);
    const evt2 = (await createRes2.json()) as { data: { id: string } };

    // 3. Quota enforcement (Starter maxEventsPerYear = 2 -> 3rd event blocked with 403 PLAN_LIMIT_REACHED)
    const createRes3 = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events`, {
      method: 'POST',
      headers: authOwner,
      body: JSON.stringify({
        title: 'Over Quota Event',
        coupleNames: 'A & B',
        weddingDate: '2026-12-30T00:00:00.000Z',
      }),
    });
    expect(createRes3.status).toBe(403);

    // 4. Edit, Publish, and Archive Event 1
    const editRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events/${evt1.data.id}`, {
      method: 'PATCH',
      headers: authOwner,
      body: JSON.stringify({ venueName: 'City Palace Courtyard' }),
    });
    expect(editRes.status).toBe(200);

    const publishRes = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${evt1.data.id}/publish`,
      { method: 'POST', headers: authOwner },
    );
    expect(publishRes.status).toBe(200);
    expect(((await publishRes.json()) as { data: { status: string } }).data.status).toBe(
      'PUBLISHED',
    );

    // 5. Assign orgAManagerId ONLY to Event 1
    const assignRes = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${evt1.data.id}/managers`,
      {
        method: 'POST',
        headers: authOwner,
        body: JSON.stringify({ userId: orgAManagerId }),
      },
    );
    expect(assignRes.status).toBe(201);

    // Event Manager sees ONLY Event 1 in listEvents and cannot open Event 2
    const mgrListRes = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events`, {
      headers: { Authorization: `Bearer ${orgAManagerToken}` },
    });
    const mgrList = (await mgrListRes.json()) as { data: Array<{ id: string }> };
    expect(mgrList.data).toHaveLength(1);
    expect(mgrList.data[0].id).toBe(evt1.data.id);

    const mgrEvt2Res = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${evt2.data.id}`,
      { headers: { Authorization: `Bearer ${orgAManagerToken}` } },
    );
    expect(mgrEvt2Res.status).toBe(403);

    // Remove Event Manager assignment + Archive Event 1
    const removeMgrRes = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${evt1.data.id}/managers/${orgAManagerId}`,
      { method: 'DELETE', headers: authOwner },
    );
    expect(removeMgrRes.status).toBe(200);

    const archiveRes = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${evt1.data.id}/archive`,
      { method: 'POST', headers: authOwner },
    );
    expect(archiveRes.status).toBe(200);
    expect(((await archiveRes.json()) as { data: { status: string } }).data.status).toBe('ARCHIVED');
  });

  it('strictly isolates organisations across all profile, staff, event, and manager APIs', async () => {
    const authA = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${orgAOwnerToken}`,
      'x-organisation-id': orgBId,
      'x-role': 'ORG_OWNER',
    };

    // Org A owner CANNOT read or mutate Org B endpoints
    expect((await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/profile`, { headers: authA })).status).toBe(403);
    expect((await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/staff`, { headers: authA })).status).toBe(403);
    expect((await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/events`, { headers: authA })).status).toBe(403);
    expect((await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/analytics`, { headers: authA })).status).toBe(403);
    expect((await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/subscription`, { headers: authA })).status).toBe(403);

    // Org A owner CANNOT access/publish/archive/edit Org B's eventId under Org A's route scope
    expect(
      (
        await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events/${orgBEventId}`, {
          headers: authA,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events/${orgBEventId}/archive`, {
          method: 'POST',
          headers: authA,
        })
      ).status,
    ).toBe(404);

    // Org A owner CANNOT update/remove Org B's staff memberId under Org A's route scope
    expect(
      (
        await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/staff/${orgBOwnerMemberId}`, {
          method: 'DELETE',
          headers: authA,
        })
      ).status,
    ).toBe(404);

    // Org A owner CANNOT assign Org B's user as Event Manager on Org A's event
    const createAEvent = await fetch(`${baseUrl}/api/v1/organisations/${orgAId}/events`, {
      method: 'POST',
      headers: authA,
      body: JSON.stringify({
        title: 'Org A Wedding',
        coupleNames: 'A & B',
        weddingDate: '2026-12-29T00:00:00.000Z',
      }),
    });
    const eventA = (await createAEvent.json()) as { data: { id: string } };

    const crossAssign = await fetch(
      `${baseUrl}/api/v1/organisations/${orgAId}/events/${eventA.data.id}/managers`,
      {
        method: 'POST',
        headers: authA,
        body: JSON.stringify({ userId: orgBOwnerId }),
      },
    );
    expect(crossAssign.status).toBe(404);

    // Confirm Org B owner can access Org B cleanly
    const ownB = await fetch(`${baseUrl}/api/v1/organisations/${orgBId}/events`, {
      headers: { Authorization: `Bearer ${orgBOwnerToken}` },
    });
    expect(ownB.status).toBe(200);
  });
});
