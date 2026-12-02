import { randomUUID } from 'node:crypto';
import type { AppPrismaClient } from '../../src/config/prisma';

type RecordRow = Record<string, unknown>;

interface Store {
  users: RecordRow[];
  otpChallenges: RecordRow[];
  organisations: RecordRow[];
  organisationMembers: RecordRow[];
  subscriptionPlans: RecordRow[];
  subscriptions: RecordRow[];
  events: RecordRow[];
  eventMembers: RecordRow[];
  eventInvitations: RecordRow[];
  eventGuests: RecordRow[];
  guestProfiles: RecordRow[];
  guestBlocks: RecordRow[];
  likes: RecordRow[];
  matches: RecordRow[];
  conversations: RecordRow[];
  messages: RecordRow[];
  giftGoals: RecordRow[];
  contributions: RecordRow[];
  payments: RecordRow[];
  paymentWebhookEvents: RecordRow[];
  paymentLedgerEntries: RecordRow[];
  notifications: RecordRow[];
  userReports: RecordRow[];
  auditLogs: RecordRow[];
}

function matchesWhere(row: RecordRow, where: RecordRow | undefined, store: Store): boolean {
  if (!where) return true;

  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;

    if (key === 'NOT') {
      const notObj = cond as RecordRow;
      if (matchesWhere(row, notObj, store)) return false;
      continue;
    }

    if (key === 'OR' && Array.isArray(cond)) {
      const matchedAny = cond.some((sub) => matchesWhere(row, sub as RecordRow, store));
      if (!matchedAny) return false;
      continue;
    }

    if (key === 'organisation' && typeof cond === 'object' && cond !== null) {
      const org = store.organisations.find((o) => o.id === row.organisationId);
      if (!org || !matchesWhere(org, cond as RecordRow, store)) return false;
      continue;
    }

    if (key === 'event' && typeof cond === 'object' && cond !== null) {
      const evt = store.events.find((e) => e.id === row.eventId);
      if (!evt || !matchesWhere(evt, cond as RecordRow, store)) return false;
      continue;
    }

    if (key === 'plan' && typeof cond === 'object' && cond !== null) {
      const plan = store.subscriptionPlans.find((p) => p.id === row.planId);
      if (!plan || !matchesWhere(plan, cond as RecordRow, store)) return false;
      continue;
    }

    if (key === 'actorUser' && typeof cond === 'object' && cond !== null) {
      const actor = store.users.find((u) => u.id === row.actorUserId);
      if (!actor || !matchesWhere(actor, cond as RecordRow, store)) return false;
      continue;
    }

    if (key === 'user' && typeof cond === 'object' && cond !== null) {
      const usr = store.users.find((u) => u.id === row.userId);
      if (!usr || !matchesWhere(usr, cond as RecordRow, store)) return false;
      continue;
    }

    if (key === 'eventMembers' && typeof cond === 'object' && cond !== null) {
      const relCond = cond as RecordRow;
      if ('some' in relCond && typeof relCond.some === 'object' && relCond.some !== null) {
        const matchedMember = store.eventMembers.some(
          (em) => em.eventId === row.id && matchesWhere(em, relCond.some as RecordRow, store),
        );
        if (!matchedMember) return false;
      }
      continue;
    }

    const val = row[key];

    if (cond === null) {
      if (val !== null && val !== undefined) return false;
      continue;
    }

    if (typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date)) {
      const op = cond as RecordRow;
      if ('in' in op && Array.isArray(op.in)) {
        if (!op.in.includes(val)) return false;
      }
      if ('contains' in op && typeof op.contains === 'string') {
        if (typeof val !== 'string') return false;
        const needle = op.mode === 'insensitive' ? op.contains.toLowerCase() : op.contains;
        const hay = op.mode === 'insensitive' ? val.toLowerCase() : val;
        if (!hay.includes(needle)) return false;
      }
      if ('gte' in op && op.gte instanceof Date) {
        if (!(val instanceof Date) || val.getTime() < op.gte.getTime()) return false;
      }
      continue;
    }

    if (val !== cond) return false;
  }

  return true;
}

function sortRows(rows: RecordRow[], orderBy: RecordRow | undefined): RecordRow[] {
  if (!orderBy) return rows;
  const entries = Object.entries(orderBy);
  if (entries.length === 0) return rows;
  const [field, dir] = entries[0];
  return [...rows].sort((a, b) => {
    const va = a[field];
    const vb = b[field];
    const cmp =
      va instanceof Date && vb instanceof Date
        ? va.getTime() - vb.getTime()
        : String(va ?? '').localeCompare(String(vb ?? ''));
    return dir === 'desc' ? -cmp : cmp;
  });
}

function hydrateRow(
  table: keyof Store,
  row: RecordRow,
  include: RecordRow | undefined,
  store: Store,
): RecordRow {
  const copy: RecordRow = { ...row };
  if (!include) return copy;

  if (table === 'organisations') {
    if (include._count) {
      copy._count = {
        events: store.events.filter((e) => e.organisationId === row.id && e.deletedAt === null)
          .length,
        members: store.organisationMembers.filter(
          (m) => m.organisationId === row.id && m.deletedAt === null,
        ).length,
      };
    }
    if (include.subscriptions && typeof include.subscriptions === 'object') {
      const subInc = include.subscriptions as RecordRow;
      let subs = store.subscriptions.filter(
        (s) =>
          s.organisationId === row.id &&
          matchesWhere(s, subInc.where as RecordRow | undefined, store),
      );
      subs = sortRows(subs, subInc.orderBy as RecordRow | undefined);
      if (typeof subInc.take === 'number') subs = subs.slice(0, subInc.take);
      copy.subscriptions = subs.map((s) =>
        hydrateRow('subscriptions', s, subInc.include as RecordRow | undefined, store),
      );
    }
    if (include.members && typeof include.members === 'object') {
      const memInc = include.members as RecordRow;
      let members = store.organisationMembers.filter(
        (m) =>
          m.organisationId === row.id &&
          matchesWhere(m, memInc.where as RecordRow | undefined, store),
      );
      members = sortRows(members, memInc.orderBy as RecordRow | undefined);
      copy.members = members.map((m) =>
        hydrateRow('organisationMembers', m, memInc.include as RecordRow | undefined, store),
      );
    }
    if (include.events && typeof include.events === 'object') {
      const evtInc = include.events as RecordRow;
      let evts = store.events.filter(
        (e) =>
          e.organisationId === row.id &&
          matchesWhere(e, evtInc.where as RecordRow | undefined, store),
      );
      evts = sortRows(evts, evtInc.orderBy as RecordRow | undefined);
      if (typeof evtInc.take === 'number') evts = evts.slice(0, evtInc.take);
      copy.events = evts.map((e) =>
        hydrateRow('events', e, evtInc.include as RecordRow | undefined, store),
      );
    }
  }

  if (table === 'organisationMembers') {
    if (include.organisation) {
      copy.organisation = store.organisations.find((o) => o.id === row.organisationId) ?? null;
    }
    if (include.user) {
      copy.user = store.users.find((u) => u.id === row.userId) ?? null;
    }
    if (include.invitedBy) {
      copy.invitedBy = store.users.find((u) => u.id === row.invitedByUserId) ?? null;
    }
  }

  if (table === 'eventMembers') {
    if (include.user) {
      copy.user = store.users.find((u) => u.id === row.userId) ?? null;
    }
    if (include.assignedBy) {
      copy.assignedBy = store.users.find((u) => u.id === row.assignedByUserId) ?? null;
    }
    if (include.event) {
      copy.event = store.events.find((e) => e.id === row.eventId) ?? null;
    }
  }

  if (table === 'subscriptions') {
    if (include.organisation) {
      copy.organisation = store.organisations.find((o) => o.id === row.organisationId) ?? null;
    }
    if (include.plan) {
      copy.plan = store.subscriptionPlans.find((p) => p.id === row.planId) ?? null;
    }
  }

  if (table === 'subscriptionPlans') {
    if (include._count) {
      copy._count = {
        subscriptions: store.subscriptions.filter(
          (s) => s.planId === row.id && ['ACTIVE', 'TRIAL'].includes(String(s.status)),
        ).length,
      };
    }
  }

  if (table === 'events') {
    if (include.organisation) {
      copy.organisation = store.organisations.find((o) => o.id === row.organisationId) ?? null;
    }
    if (include._count) {
      copy._count = {
        eventGuests: store.eventGuests.filter(
          (g) => g.eventId === row.id && g.deletedAt === null,
        ).length,
        giftGoals: store.giftGoals.filter((g) => g.eventId === row.id && g.deletedAt === null)
          .length,
      };
    }
  }

  if (table === 'eventInvitations') {
    if (include.createdBy) {
      copy.createdBy = store.users.find((u) => u.id === row.createdByUserId) ?? null;
    }
    if (include.event) {
      const evt = store.events.find((e) => e.id === row.eventId) ?? null;
      const evtObj =
        typeof include.event === 'object' && include.event !== null
          ? (include.event as RecordRow)
          : undefined;
      const evtInc = (evtObj?.include ?? evtObj?.select) as RecordRow | undefined;
      copy.event = evt ? hydrateRow('events', evt, evtInc, store) : null;
    }
  }

  if (table === 'eventGuests') {
    if (include.event) {
      const evt = store.events.find((e) => e.id === row.eventId) ?? null;
      const evtObj =
        typeof include.event === 'object' && include.event !== null
          ? (include.event as RecordRow)
          : undefined;
      const evtInc = (evtObj?.include ?? evtObj?.select) as RecordRow | undefined;
      copy.event = evt ? hydrateRow('events', evt, evtInc, store) : null;
    }
    if (include.profile) {
      const prof = store.guestProfiles.find((p) => p.eventGuestId === row.id) ?? null;
      const profObj =
        typeof include.profile === 'object' && include.profile !== null
          ? (include.profile as RecordRow)
          : undefined;
      const profInc = (profObj?.include ?? profObj?.select) as RecordRow | undefined;
      copy.profile = prof ? hydrateRow('guestProfiles', prof, profInc, store) : null;
    }
  }

  if (table === 'guestProfiles') {
    if (include.eventGuest) {
      copy.eventGuest = store.eventGuests.find((g) => g.id === row.eventGuestId) ?? null;
    }
  }

  if (table === 'matches') {
    if (include.conversation) {
      copy.conversation = store.conversations.find((c) => c.matchId === row.id) ?? null;
    }
    if (include.guestA) {
      const ga = store.eventGuests.find((g) => g.id === row.guestAId) ?? null;
      const gaObj =
        typeof include.guestA === 'object' && include.guestA !== null
          ? (include.guestA as RecordRow)
          : undefined;
      const gaInc = (gaObj?.include ?? gaObj?.select) as RecordRow | undefined;
      copy.guestA = ga ? hydrateRow('eventGuests', ga, gaInc, store) : null;
    }
    if (include.guestB) {
      const gb = store.eventGuests.find((g) => g.id === row.guestBId) ?? null;
      const gbObj =
        typeof include.guestB === 'object' && include.guestB !== null
          ? (include.guestB as RecordRow)
          : undefined;
      const gbInc = (gbObj?.include ?? gbObj?.select) as RecordRow | undefined;
      copy.guestB = gb ? hydrateRow('eventGuests', gb, gbInc, store) : null;
    }
  }

  if (table === 'conversations') {
    if (include.match) {
      const m = store.matches.find((item) => item.id === row.matchId) ?? null;
      const mObj =
        typeof include.match === 'object' && include.match !== null
          ? (include.match as RecordRow)
          : undefined;
      const mInc = (mObj?.include ?? mObj?.select) as RecordRow | undefined;
      copy.match = m ? hydrateRow('matches', m, mInc, store) : null;
    }
  }

  if (table === 'messages') {
    if (include.sender) {
      copy.sender = store.eventGuests.find((g) => g.id === row.senderEventGuestId) ?? null;
    }
    if (include.conversation) {
      const c = store.conversations.find((item) => item.id === row.conversationId) ?? null;
      const cObj =
        typeof include.conversation === 'object' && include.conversation !== null
          ? (include.conversation as RecordRow)
          : undefined;
      const cInc = (cObj?.include ?? cObj?.select) as RecordRow | undefined;
      copy.conversation = c ? hydrateRow('conversations', c, cInc, store) : null;
    }
  }

  if (table === 'contributions') {
    if (include.organisation) {
      copy.organisation = store.organisations.find((o) => o.id === row.organisationId) ?? null;
    }
    if (include.event) {
      const evt = store.events.find((e) => e.id === row.eventId) ?? null;
      const evtObj =
        typeof include.event === 'object' && include.event !== null
          ? (include.event as RecordRow)
          : undefined;
      const evtInc = (evtObj?.include ?? evtObj?.select) as RecordRow | undefined;
      copy.event = evt ? hydrateRow('events', evt, evtInc, store) : null;
    }
    if (include.giftGoal) {
      copy.giftGoal = store.giftGoals.find((g) => g.id === row.giftGoalId) ?? null;
    }
    if (include.payments) {
      const pObj =
        typeof include.payments === 'object' && include.payments !== null
          ? (include.payments as RecordRow)
          : undefined;
      let pays = store.payments.filter((p) => p.contributionId === row.id);
      pays = sortRows(pays, pObj?.orderBy as RecordRow | undefined);
      if (typeof pObj?.take === 'number') pays = pays.slice(0, pObj.take);
      copy.payments = pays;
    }
  }

  if (table === 'payments') {
    if (include.contribution) {
      const c = store.contributions.find((item) => item.id === row.contributionId) ?? null;
      const cObj =
        typeof include.contribution === 'object' && include.contribution !== null
          ? (include.contribution as RecordRow)
          : undefined;
      const cInc = (cObj?.include ?? cObj?.select) as RecordRow | undefined;
      copy.contribution = c ? hydrateRow('contributions', c, cInc, store) : null;
    }
  }

  if (table === 'auditLogs') {
    if (include.organisation) {
      copy.organisation = store.organisations.find((o) => o.id === row.organisationId) ?? null;
    }
    if (include.event) {
      copy.event = store.events.find((e) => e.id === row.eventId) ?? null;
    }
    if (include.actorUser) {
      copy.actorUser = store.users.find((u) => u.id === row.actorUserId) ?? null;
    }
  }

  return copy;
}

function makeDelegate(table: keyof Store, store: Store, defaults: RecordRow) {
  return {
    async findUnique(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      const matched = store[table].filter((r) => matchesWhere(r, where, store));
      if (matched.length === 0) return null;
      const relations = (args.include ?? args.select) as RecordRow | undefined;
      return hydrateRow(table, matched[0], relations, store);
    },
    async findFirst(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      let matched = store[table].filter((r) => matchesWhere(r, where, store));
      matched = sortRows(matched, args.orderBy as RecordRow | undefined);
      if (matched.length === 0) return null;
      const relations = (args.include ?? args.select) as RecordRow | undefined;
      return hydrateRow(table, matched[0], relations, store);
    },
    async findMany(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      let matched = store[table].filter((r) => matchesWhere(r, where, store));
      matched = sortRows(matched, args.orderBy as RecordRow | undefined);
      const skip = typeof args.skip === 'number' ? args.skip : 0;
      const take = typeof args.take === 'number' ? args.take : matched.length;
      matched = matched.slice(skip, skip + take);
      const relations = (args.include ?? args.select) as RecordRow | undefined;
      return matched.map((r) => hydrateRow(table, r, relations, store));
    },
    async count(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      return store[table].filter((r) => matchesWhere(r, where, store)).length;
    },
    async create(args: RecordRow) {
      const now = new Date();
      const row: RecordRow = {
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
        ...defaults,
        ...(args.data as RecordRow),
      };
      store[table].push(row);
      const relations = (args.include ?? args.select) as RecordRow | undefined;
      return hydrateRow(table, row, relations, store);
    },
    async update(args: RecordRow) {
      const where = args.where as RecordRow;
      const idx = store[table].findIndex((r) => matchesWhere(r, where, store));
      if (idx === -1) throw new Error(`Record not found in ${String(table)}`);
      const updated: RecordRow = {
        ...store[table][idx],
        ...(args.data as RecordRow),
        updatedAt: new Date(),
      };
      store[table][idx] = updated;
      const relations = (args.include ?? args.select) as RecordRow | undefined;
      return hydrateRow(table, updated, relations, store);
    },
    async updateMany(args: RecordRow) {
      const where = args.where as RecordRow | undefined;
      const data = args.data as RecordRow;
      let count = 0;
      for (let i = 0; i < store[table].length; i++) {
        if (matchesWhere(store[table][i], where, store)) {
          store[table][i] = { ...store[table][i], ...data, updatedAt: new Date() };
          count++;
        }
      }
      return { count };
    },
    async delete(args: RecordRow) {
      const where = args.where as RecordRow;
      const idx = store[table].findIndex((r) => matchesWhere(r, where, store));
      if (idx === -1) throw new Error(`Record not found in ${String(table)}`);
      const [removed] = store[table].splice(idx, 1);
      return removed;
    },
    async deleteMany(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      const before = store[table].length;
      store[table] = store[table].filter((r) => !matchesWhere(r, where, store));
      return { count: before - store[table].length };
    },
    async aggregate(args: RecordRow = {}) {
      const where = args.where as RecordRow | undefined;
      const matched = store[table].filter((r) => matchesWhere(r, where, store));
      const sumSpec = (args._sum as RecordRow | undefined) ?? {};
      const _sum: Record<string, number | null> = {};
      for (const field of Object.keys(sumSpec)) {
        _sum[field] = matched.reduce((acc, row) => acc + Number(row[field] ?? 0), 0);
      }
      return {
        _count: { _all: matched.length },
        _sum,
      };
    },
  };
}

export function createInMemoryPrisma(): { db: AppPrismaClient; store: Store } {
  const store: Store = {
    users: [],
    otpChallenges: [],
    organisations: [],
    organisationMembers: [],
    subscriptionPlans: [],
    subscriptions: [],
    events: [],
    eventMembers: [],
    eventInvitations: [],
    eventGuests: [],
    guestProfiles: [],
    guestBlocks: [],
    likes: [],
    matches: [],
    conversations: [],
    messages: [],
    giftGoals: [],
    contributions: [],
    payments: [],
    paymentWebhookEvents: [],
    paymentLedgerEntries: [],
    notifications: [],
    userReports: [],
    auditLogs: [],
  };

  const client = {
    user: makeDelegate('users', store, {
      mobileCountryCode: '+91',
      mobileNumber: null,
      email: null,
      passwordHash: null,
      fullName: null,
      globalRole: 'USER',
      isActive: true,
      dpdpConsentAt: null,
      dpdpConsentVersion: null,
      deletedAt: null,
    }),
    otpChallenge: makeDelegate('otpChallenges', store, {
      attempts: 0,
      maxAttempts: 5,
      ipAddress: null,
      verifiedAt: null,
    }),
    organisation: makeDelegate('organisations', store, {
      legalName: null,
      gstin: null,
      supportEmail: null,
      supportPhone: null,
      logoUrl: null,
      status: 'ACTIVE',
      gatewayKycStatus: 'NOT_STARTED',
      deletedAt: null,
    }),
    organisationMember: makeDelegate('organisationMembers', store, {
      status: 'INVITED',
      invitedByUserId: null,
      joinedAt: null,
      deletedAt: null,
    }),
    subscriptionPlan: makeDelegate('subscriptionPlans', store, {
      description: null,
      isActive: true,
    }),
    subscription: makeDelegate('subscriptions', store, {
      cancelAtPeriodEnd: false,
    }),
    event: makeDelegate('events', store, {
      brideName: null,
      groomName: null,
      venueName: null,
      venueCity: null,
      status: 'DRAFT',
      matchmakingEnabled: true,
      giftsEnabled: true,
      platformFeeBps: 200,
      deletedAt: null,
    }),
    eventMember: makeDelegate('eventMembers', store, {}),
    eventInvitation: makeDelegate('eventInvitations', store, {
      qrImageUrl: null,
      maxUses: null,
      usesCount: 0,
      expiresAt: null,
      isActive: true,
      createdByUserId: null,
    }),
    eventGuest: makeDelegate('eventGuests', store, {
      invitationId: null,
      role: 'GUEST',
      rsvpStatus: 'JOINED',
      guestSide: 'BOTH',
      matchmakingOptIn: false,
      matchmakingConsentAt: null,
      ageVerified18Plus: false,
      status: 'ACTIVE',
      joinedAt: new Date(),
      deletedAt: null,
    }),
    guestProfile: makeDelegate('guestProfiles', store, {
      bio: null,
      city: null,
      occupation: null,
      interests: [],
      photosJson: [],
      preferredMinAge: 18,
      preferredMaxAge: 99,
      preferredSides: [],
      showInDiscovery: true,
      showAge: true,
      isProfileComplete: false,
      deletedAt: null,
    }),
    guestBlock: makeDelegate('guestBlocks', store, {
      reason: null,
    }),
    like: makeDelegate('likes', store, {}),
    match: makeDelegate('matches', store, {
      status: 'ACTIVE',
      matchedAt: new Date(),
      unmatchedAt: null,
      unmatchedByGuestId: null,
    }),
    conversation: makeDelegate('conversations', store, {
      lastMessageAt: null,
      lastMessagePreview: null,
    }),
    message: makeDelegate('messages', store, {
      messageType: 'TEXT',
      attachmentKey: null,
      readAt: null,
      deletedAt: null,
    }),
    giftGoal: makeDelegate('giftGoals', store, {
      collectedAmountPaise: 0,
      currency: 'INR',
      visibility: 'PUBLIC',
      isPublished: false,
      publishedAt: null,
      sortOrder: 0,
      isCompleted: false,
      deletedAt: null,
    }),
    contribution: makeDelegate('contributions', store, {
      gatewayFeePaise: 0,
      refundedAmountPaise: 0,
      currency: 'INR',
      isMessagePublic: true,
      isAnonymous: false,
      receiptNumber: null,
      receiptUrl: null,
    }),
    payment: makeDelegate('payments', store, {
      gatewayPaymentId: null,
      gatewaySignature: null,
      gatewayTransferId: null,
      gatewayRefundId: null,
      refundedAmountPaise: 0,
      currency: 'INR',
      status: 'CREATED',
      failureCode: null,
      failureReason: null,
      refundReason: null,
      rawOrderPayload: null,
      feeBreakupJson: null,
      verifiedAt: null,
      refundedAt: null,
    }),
    paymentWebhookEvent: makeDelegate('paymentWebhookEvents', store, {
      processedAt: null,
      processingError: null,
    }),
    paymentLedgerEntry: makeDelegate('paymentLedgerEntries', store, {
      gatewayReferenceId: null,
    }),
    notification: makeDelegate('notifications', store, {
      organisationId: null,
      eventId: null,
      readAt: null,
      sentAt: null,
    }),
    userReport: makeDelegate('userReports', store, {
      eventId: null,
      reporterEventGuestId: null,
      reportedUserId: null,
      reportedEventGuestId: null,
      details: null,
      status: 'OPEN',
      reviewedByUserId: null,
      resolutionNotes: null,
      resolvedAt: null,
    }),
    auditLog: makeDelegate('auditLogs', store, {
      organisationId: null,
      eventId: null,
      actorUserId: null,
      entityId: null,
      metadataJson: null,
      ipAddress: null,
      userAgent: null,
      requestId: null,
    }),
    async $transaction<T>(fn: (tx: Omit<AppPrismaClient, '$transaction'>) => Promise<T>): Promise<T> {
      const snapshot = structuredClone(store);
      try {
        return await fn(client as unknown as Omit<AppPrismaClient, '$transaction'>);
      } catch (err) {
        (Object.keys(store) as Array<keyof Store>).forEach((k) => {
          store[k] = snapshot[k];
        });
        throw err;
      }
    },
  };

  return { db: client as unknown as AppPrismaClient, store };
}
