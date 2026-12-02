import http from 'node:http';
import { randomUUID } from 'node:crypto';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createAuthMiddleware } from '../src/middlewares/auth.middleware';
import { requireOrgAccess } from '../src/middlewares/rbac.middleware';
import { sendSuccess } from '../src/utils/api-response';
import { signAccessToken } from '../src/utils/jwt';
import { createInMemoryPrisma } from './helpers/in-memory-prisma';

describe('Multi-Tenant Isolation & Cross-Tenant Boundary Enforcement', () => {
  const { db, store } = createInMemoryPrisma();
  let adminServer: http.Server;
  let adminBaseUrl: string;
  let tenantProbeServer: http.Server;
  let tenantProbeBaseUrl: string;

  const superAdminId = randomUUID();
  const orgAOwnerId = randomUUID();
  const orgBOwnerId = randomUUID();
  const orgAId = randomUUID();
  const orgBId = randomUUID();
  const orgBInviteId = randomUUID();
  const planId = randomUUID();

  let superAdminToken: string;
  let orgAOwnerToken: string;
  let orgBOwnerToken: string;

  beforeAll(async () => {
    const app = createApp({ db });
    adminServer = http.createServer(app);
    await new Promise<void>((resolve) => adminServer.listen(0, '127.0.0.1', () => resolve()));
    const adminAddr = adminServer.address();
    if (!adminAddr || typeof adminAddr === 'string') throw new Error('Invalid admin port');
    adminBaseUrl = `http://127.0.0.1:${adminAddr.port}`;

    // Isolated Express harness mounting requireOrgAccess directly to verify middleware enforcement
    const probeApp = express();
    const authMw = createAuthMiddleware(db);
    probeApp.get(
      '/org-probe/:orgId/summary',
      authMw,
      requireOrgAccess(db, ['ORG_OWNER', 'ORG_ADMIN'], 'orgId'),
      (req, res) => {
        sendSuccess(res, { verifiedTenant: req.tenant });
      },
    );
    probeApp.use(
      (
        err: { statusCode?: number; code?: string; message?: string },
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        res.status(err.statusCode ?? 500).json({
          success: false,
          error: { code: err.code ?? 'ERR', message: err.message ?? 'Error' },
        });
      },
    );
    tenantProbeServer = http.createServer(probeApp);
    await new Promise<void>((resolve) =>
      tenantProbeServer.listen(0, '127.0.0.1', () => resolve()),
    );
    const probeAddr = tenantProbeServer.address();
    if (!probeAddr || typeof probeAddr === 'string') throw new Error('Invalid probe port');
    tenantProbeBaseUrl = `http://127.0.0.1:${probeAddr.port}`;
  });

  afterAll(async () => {
    await Promise.all([
      new Promise<void>((resolve, reject) =>
        adminServer.close((err) => (err ? reject(err) : resolve())),
      ),
      new Promise<void>((resolve, reject) =>
        tenantProbeServer.close((err) => (err ? reject(err) : resolve())),
      ),
    ]);
  });

  beforeEach(() => {
    (Object.keys(store) as Array<keyof typeof store>).forEach((k) => {
      store[k] = [];
    });

    store.users.push(
      {
        id: superAdminId,
        email: 'admin@wedora.in',
        fullName: 'Super Admin',
        globalRole: 'SUPER_ADMIN',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgAOwnerId,
        email: 'owner.a@wedora.in',
        fullName: 'Owner A',
        globalRole: 'USER',
        isActive: true,
        mobileCountryCode: '+91',
        mobileNumber: null,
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
        mobileNumber: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.organisations.push(
      {
        id: orgAId,
        name: 'Udaipur Royal Planners',
        slug: 'udaipur-royal',
        status: 'ACTIVE',
        gatewayKycStatus: 'VERIFIED',
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBId,
        name: 'Jaipur Heritage Events',
        slug: 'jaipur-heritage',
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
        invitedByUserId: superAdminId,
        joinedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: orgBInviteId,
        organisationId: orgBId,
        userId: orgBOwnerId,
        role: 'ORG_OWNER',
        status: 'INVITED',
        invitedByUserId: superAdminId,
        joinedAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.subscriptionPlans.push({
      id: planId,
      code: 'STARTER',
      name: 'Atelier Starter',
      monthlyPricePaise: 999900,
      annualPricePaise: 9999000,
      maxEventsPerYear: 10,
      maxGuestsPerEvent: 400,
      featuresJson: { matchmaking: true, giftGoals: true },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    store.subscriptions.push(
      {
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
      },
      {
        id: randomUUID(),
        organisationId: orgBId,
        planId,
        status: 'TRIAL',
        billingCycle: 'MONTHLY',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 86400000),
        cancelAtPeriodEnd: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.events.push(
      {
        id: randomUUID(),
        organisationId: orgAId,
        slug: 'org-a-wedding',
        title: 'Org A Palace Wedding',
        coupleNames: 'Riya & Dev',
        weddingDate: new Date(),
        venueCity: 'Udaipur',
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: randomUUID(),
        organisationId: orgBId,
        slug: 'org-b-wedding',
        title: 'Org B Fort Wedding',
        coupleNames: 'Tara & Vikram',
        weddingDate: new Date(),
        venueCity: 'Jaipur',
        status: 'PUBLISHED',
        matchmakingEnabled: true,
        giftsEnabled: true,
        platformFeeBps: 200,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    );

    store.auditLogs.push(
      {
        id: randomUUID(),
        organisationId: orgAId,
        eventId: null,
        actorUserId: superAdminId,
        actorRole: 'SUPER_ADMIN',
        action: 'ORG_CREATED',
        entityType: 'Organisation',
        entityId: orgAId,
        metadataJson: {},
        createdAt: new Date(),
      },
      {
        id: randomUUID(),
        organisationId: orgBId,
        eventId: null,
        actorUserId: superAdminId,
        actorRole: 'SUPER_ADMIN',
        action: 'ORG_CREATED',
        entityType: 'Organisation',
        entityId: orgBId,
        metadataJson: {},
        createdAt: new Date(),
      },
    );

    superAdminToken = signAccessToken({ userId: superAdminId, globalRole: 'SUPER_ADMIN' });
    orgAOwnerToken = signAccessToken({ userId: orgAOwnerId, globalRole: 'USER' });
    orgBOwnerToken = signAccessToken({ userId: orgBOwnerId, globalRole: 'USER' });
  });

  it('prevents cross-tenant access between Organisation A and Organisation B and respects suspension', async () => {
    // Org A owner can access Org A
    const ownAccess = await fetch(`${tenantProbeBaseUrl}/org-probe/${orgAId}/summary`, {
      headers: { Authorization: `Bearer ${orgAOwnerToken}` },
    });
    expect(ownAccess.status).toBe(200);

    // Org A owner CANNOT access Org B even with spoofed headers
    const crossTenant = await fetch(`${tenantProbeBaseUrl}/org-probe/${orgBId}/summary`, {
      headers: {
        Authorization: `Bearer ${orgAOwnerToken}`,
        'x-organisation-id': orgAId,
        'x-role': 'ORG_OWNER',
      },
    });
    expect(crossTenant.status).toBe(403);

    // Invited (non-ACTIVE) Org B owner cannot access Org B until invite is accepted
    const invitedBlocked = await fetch(`${tenantProbeBaseUrl}/org-probe/${orgBId}/summary`, {
      headers: { Authorization: `Bearer ${orgBOwnerToken}` },
    });
    expect(invitedBlocked.status).toBe(403);

    // Super Admin suspends Org A -> Org A owner is immediately blocked
    const suspendRes = await fetch(`${adminBaseUrl}/api/v1/admin/organisations/${orgAId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${superAdminToken}`,
      },
      body: JSON.stringify({ status: 'SUSPENDED', reason: 'Compliance hold' }),
    });
    expect(suspendRes.status).toBe(200);

    const blockedSuspended = await fetch(`${tenantProbeBaseUrl}/org-probe/${orgAId}/summary`, {
      headers: { Authorization: `Bearer ${orgAOwnerToken}` },
    });
    expect(blockedSuspended.status).toBe(403);
    const suspendedErr = (await blockedSuspended.json()) as { error: { code: string } };
    expect(suspendedErr.error.code).toBe('ORGANISATION_INACTIVE');
  });

  it('strictly scopes admin queries and mutations by organisationId without cross-tenant bleed', async () => {
    const authHeader = { Authorization: `Bearer ${superAdminToken}` };

    const eventsARes = await fetch(
      `${adminBaseUrl}/api/v1/admin/events?organisationId=${orgAId}`,
      { headers: authHeader },
    );
    const eventsA = (await eventsARes.json()) as {
      data: Array<{ organisationId: string; title: string }>;
    };
    expect(eventsA.data).toHaveLength(1);
    expect(eventsA.data[0].organisationId).toBe(orgAId);
    expect(eventsA.data[0].title).toBe('Org A Palace Wedding');

    const subsARes = await fetch(
      `${adminBaseUrl}/api/v1/admin/subscriptions?organisationId=${orgAId}`,
      { headers: authHeader },
    );
    const subsA = (await subsARes.json()) as {
      data: Array<{ organisationId: string }>;
    };
    expect(subsA.data).toHaveLength(1);
    expect(subsA.data[0].organisationId).toBe(orgAId);

    const logsBRes = await fetch(
      `${adminBaseUrl}/api/v1/admin/audit-logs?organisationId=${orgBId}`,
      { headers: authHeader },
    );
    const logsB = (await logsBRes.json()) as {
      data: Array<{ organisationId: string }>;
    };
    expect(logsB.data).toHaveLength(1);
    expect(logsB.data[0].organisationId).toBe(orgBId);

    // Attempting to revoke Org B's invitation under Org A's URL scope MUST fail with 404
    const crossRevoke = await fetch(
      `${adminBaseUrl}/api/v1/admin/organisations/${orgAId}/owner-invitations/${orgBInviteId}`,
      { method: 'DELETE', headers: authHeader },
    );
    expect(crossRevoke.status).toBe(404);
  });
});
