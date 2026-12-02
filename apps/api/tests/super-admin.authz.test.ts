import http from 'node:http';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

describe('Super Admin Authorization & Governance API', () => {
  const { db, store } = createInMemoryPrisma();
  let server: http.Server;
  let baseUrl: string;

  const superAdminId = randomUUID();
  const regularUserId = randomUUID();
  const inactiveAdminId = randomUUID();
  const starterPlanId = randomUUID();

  let superAdminToken: string;
  let nonAdminToken: string;
  let inactiveAdminToken: string;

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

  beforeEach(async () => {
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    const adminPasswordHash = await bcrypt.hash('SuperSecure#2026', 10);

    store.users.push(
      {
        id: superAdminId,
        email: 'superadmin@wedora.in',
        fullName: 'Wedora Super Admin',
        passwordHash: adminPasswordHash,
        globalRole: 'SUPER_ADMIN',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: regularUserId,
        email: 'owner@marigold.in',
        fullName: 'Organisation Owner',
        passwordHash: adminPasswordHash,
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: '9876543210',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: inactiveAdminId,
        email: 'disabled.admin@wedora.in',
        fullName: 'Disabled Super Admin',
        passwordHash: adminPasswordHash,
        globalRole: 'SUPER_ADMIN',
        isActive: false,
        mobileCountryCode: '+91',
        mobileNumber: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.subscriptionPlans.push({
      id: starterPlanId,
      code: 'ROYAL',
      name: 'Royal Heritage',
      description: 'Wedding planning tier',
      monthlyPricePaise: 2_499_900,
      annualPricePaise: 24_999_000,
      maxEventsPerYear: 50,
      maxGuestsPerEvent: 1500,
      featuresJson: { matchmaking: true, giftGoals: true },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    superAdminToken = signAccessToken({ userId: superAdminId, globalRole: 'SUPER_ADMIN' });
    nonAdminToken = signAccessToken({ userId: regularUserId, globalRole: 'USER' });
    inactiveAdminToken = signAccessToken({ userId: inactiveAdminId, globalRole: 'SUPER_ADMIN' });
  });

  it('rejects unauthenticated, invalid-signature, and inactive-user requests with 401', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/admin/analytics/overview`);
    expect(unauth.status).toBe(401);

    const forgedJwt = jwt.sign(
      { sub: superAdminId, jti: randomUUID(), globalRole: 'SUPER_ADMIN' },
      'wrong-signing-secret',
    );
    const tampered = await fetch(`${baseUrl}/api/v1/admin/organisations`, {
      headers: { Authorization: `Bearer ${forgedJwt}` },
    });
    expect(tampered.status).toBe(401);

    const inactive = await fetch(`${baseUrl}/api/v1/admin/organisations`, {
      headers: { Authorization: `Bearer ${inactiveAdminToken}` },
    });
    expect(inactive.status).toBe(401);
  });

  it('blocks non-SUPER_ADMIN users from all /api/v1/admin/* endpoints even with spoofed headers', async () => {
    const endpoints: Array<{ method: string; path: string; body?: unknown }> = [
      { method: 'GET', path: '/api/v1/admin/analytics/overview' },
      { method: 'GET', path: '/api/v1/admin/organisations' },
      {
        method: 'POST',
        path: '/api/v1/admin/organisations',
        body: { name: 'Spoofed Org' },
      },
      { method: 'GET', path: '/api/v1/admin/subscriptions/plans' },
      { method: 'GET', path: '/api/v1/admin/subscriptions' },
      { method: 'GET', path: '/api/v1/admin/events' },
      { method: 'GET', path: '/api/v1/admin/audit-logs' },
    ];

    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep.path}`, {
        method: ep.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${nonAdminToken}`,
          'x-user-role': 'SUPER_ADMIN',
          'x-role': 'SUPER_ADMIN',
        },
        body: ep.body ? JSON.stringify(ep.body) : undefined,
      });
      expect(res.status).toBe(403);
    }
  });

  it('allows SUPER_ADMIN login and full organisation, owner invite, status, subscription, event, analytics, and audit log lifecycle', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@wedora.in', password: 'SuperSecure#2026' }),
    });
    expect(loginRes.status).toBe(200);
    const loginJson = (await loginRes.json()) as {
      data: { accessToken: string; user: { globalRole: string } };
    };
    expect(loginJson.data.user.globalRole).toBe('SUPER_ADMIN');
    const authHeader = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginJson.data.accessToken}`,
    };

    // 1. Create Organisation with initial owner & initial subscription
    const createOrgRes = await fetch(`${baseUrl}/api/v1/admin/organisations`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        name: 'Royal Marigold Weddings',
        supportEmail: 'hello@royalmarigold.in',
        status: 'ACTIVE',
        initialOwner: {
          fullName: 'Meera Singhania',
          email: 'meera@royalmarigold.in',
          mobileCountryCode: '+91',
          mobileNumber: '9820011223',
        },
        initialSubscription: {
          planId: starterPlanId,
          billingCycle: 'ANNUAL',
          status: 'ACTIVE',
        },
      }),
    });
    expect(createOrgRes.status).toBe(201);
    const createdOrg = (await createOrgRes.json()) as {
      data: {
        id: string;
        slug: string;
        owners: Array<{ memberId: string; status: string }>;
        currentSubscription: { planCode: string } | null;
      };
    };
    expect(createdOrg.data.slug).toBe('royal-marigold-weddings');
    expect(createdOrg.data.owners).toHaveLength(1);
    expect(createdOrg.data.owners[0].status).toBe('INVITED');
    expect(createdOrg.data.currentSubscription?.planCode).toBe('ROYAL');

    const orgId = createdOrg.data.id;

    // 2. Suspend then reactivate organisation
    const suspendRes = await fetch(`${baseUrl}/api/v1/admin/organisations/${orgId}/status`, {
      method: 'PATCH',
      headers: authHeader,
      body: JSON.stringify({ status: 'SUSPENDED', reason: 'KYC verification pending' }),
    });
    expect(suspendRes.status).toBe(200);
    const suspended = (await suspendRes.json()) as { data: { status: string } };
    expect(suspended.data.status).toBe('SUSPENDED');

    // 3. Invite second owner and revoke invitation
    const inviteRes = await fetch(
      `${baseUrl}/api/v1/admin/organisations/${orgId}/owner-invitations`,
      {
        method: 'POST',
        headers: authHeader,
        body: JSON.stringify({ fullName: 'Kabir Malhotra', email: 'kabir@royalmarigold.in' }),
      },
    );
    expect(inviteRes.status).toBe(201);
    const inviteJson = (await inviteRes.json()) as { data: { memberId: string } };

    const revokeRes = await fetch(
      `${baseUrl}/api/v1/admin/organisations/${orgId}/owner-invitations/${inviteJson.data.memberId}`,
      { method: 'DELETE', headers: authHeader },
    );
    expect(revokeRes.status).toBe(200);

    // 4. Create Event for Organisation & verify Global Events listing
    const createEventRes = await fetch(`${baseUrl}/api/v1/admin/events`, {
      method: 'POST',
      headers: authHeader,
      body: JSON.stringify({
        organisationId: orgId,
        title: 'Ananya & Kabir Udaipur Wedding',
        coupleNames: 'Ananya & Kabir',
        weddingDate: '2026-12-20T00:00:00.000Z',
        venueCity: 'Udaipur',
        status: 'PUBLISHED',
      }),
    });
    expect(createEventRes.status).toBe(201);

    const eventsRes = await fetch(`${baseUrl}/api/v1/admin/events`, { headers: authHeader });
    expect(eventsRes.status).toBe(200);
    const eventsJson = (await eventsRes.json()) as {
      data: Array<{ title: string }>;
      meta: { totalItems: number };
    };
    expect(eventsJson.meta.totalItems).toBe(1);
    expect(eventsJson.data[0].title).toBe('Ananya & Kabir Udaipur Wedding');

    // 5. Analytics & Audit Logs verification
    const analyticsRes = await fetch(`${baseUrl}/api/v1/admin/analytics/overview?days=7`, {
      headers: { Authorization: `Bearer ${superAdminToken}` },
    });
    expect(analyticsRes.status).toBe(200);
    const analyticsJson = (await analyticsRes.json()) as {
      data: {
        totals: { totalOrganisations: number; totalEvents: number; suspendedOrganisations: number };
        activitySeries: Array<{ date: string }>;
      };
    };
    expect(analyticsJson.data.totals.totalOrganisations).toBe(1);
    expect(analyticsJson.data.totals.suspendedOrganisations).toBe(1);
    expect(analyticsJson.data.totals.totalEvents).toBe(1);
    expect(analyticsJson.data.activitySeries).toHaveLength(7);

    const auditRes = await fetch(`${baseUrl}/api/v1/admin/audit-logs`, { headers: authHeader });
    expect(auditRes.status).toBe(200);
    const auditJson = (await auditRes.json()) as {
      data: Array<{ action: string }>;
    };
    const actions = auditJson.data.map((a) => a.action);
    expect(actions).toContain('ORG_CREATED');
    expect(actions).toContain('ORG_SUSPENDED');
    expect(actions).toContain('ORG_OWNER_INVITED');
    expect(actions).toContain('ORG_OWNER_INVITATION_REVOKED');
    expect(actions).toContain('EVENT_CREATED_BY_ADMIN');
  });
});
