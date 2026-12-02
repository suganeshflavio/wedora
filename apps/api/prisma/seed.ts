import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

for (const envPath of [
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(process.cwd(), '.env'),
]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const prisma = new PrismaClient();

async function upsertDemoUser(params: {
  email: string;
  fullName: string;
  mobileNumber: string;
  passwordHash: string;
  globalRole?: 'SUPER_ADMIN' | 'USER';
}) {
  const normalizedEmail = params.email.toLowerCase();
  const existingByEmailOrPhone = await prisma.user.findFirst({
    where: {
      OR: [
        { email: normalizedEmail },
        { mobileNumber: params.mobileNumber },
      ],
    },
  });

  if (existingByEmailOrPhone) {
    return prisma.user.update({
      where: { id: existingByEmailOrPhone.id },
      data: {
        email: normalizedEmail,
        fullName: params.fullName,
        mobileCountryCode: '+91',
        mobileNumber: params.mobileNumber,
        passwordHash: params.passwordHash,
        globalRole: params.globalRole ?? 'USER',
        isActive: true,
        deletedAt: null,
      },
    });
  }

  return prisma.user.create({
    data: {
      email: normalizedEmail,
      fullName: params.fullName,
      mobileCountryCode: '+91',
      mobileNumber: params.mobileNumber,
      passwordHash: params.passwordHash,
      globalRole: params.globalRole ?? 'USER',
      isActive: true,
      dpdpConsentAt: new Date(),
      dpdpConsentVersion: 'v1.0',
    },
  });
}

async function seed(): Promise<void> {
  const adminEmail = (
    process.env.SEED_SUPER_ADMIN_EMAIL ?? 'superadmin@wedora.in'
  ).toLowerCase();
  const configuredPassword = process.env.SEED_SUPER_ADMIN_PASSWORD;
  const generatedPassword =
    configuredPassword ?? randomBytes(12).toString('base64url');
  const adminPasswordHash = await bcrypt.hash(generatedPassword, 12);
  const demoPasswordPlain = 'WedoraDemo@123';
  const demoPasswordHash = await bcrypt.hash(demoPasswordPlain, 10);

  const superAdmin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      globalRole: 'SUPER_ADMIN',
      passwordHash: adminPasswordHash,
      isActive: true,
      deletedAt: null,
    },
    create: {
      email: adminEmail,
      fullName: 'Wedora Platform Super Admin',
      passwordHash: adminPasswordHash,
      globalRole: 'SUPER_ADMIN',
      isActive: true,
    },
  });

  const plans = [
    {
      code: 'STARTER',
      name: 'Atelier Starter',
      description:
        'Essential suite for boutique wedding planners launching digital gifts and QR onboarding.',
      monthlyPricePaise: 999_900,
      annualPricePaise: 9_999_000,
      maxEventsPerYear: 12,
      maxGuestsPerEvent: 400,
      featuresJson: {
        matchmaking: true,
        giftGoals: true,
        customBranding: false,
        analyticsExport: false,
        prioritySupport: false,
      },
    },
    {
      code: 'ROYAL',
      name: 'Royal Heritage',
      description:
        'Built for destination wedding agencies managing high-volume guest matchmaking and custom branding.',
      monthlyPricePaise: 2_499_900,
      annualPricePaise: 24_999_000,
      maxEventsPerYear: 50,
      maxGuestsPerEvent: 1500,
      featuresJson: {
        matchmaking: true,
        giftGoals: true,
        customBranding: true,
        analyticsExport: true,
        prioritySupport: false,
      },
    },
    {
      code: 'IMPERIAL',
      name: 'Imperial Bespoke',
      description:
        'Enterprise hospitality tier with unlimited annual events, dedicated concierge, and exportable reports.',
      monthlyPricePaise: 4_999_900,
      annualPricePaise: 49_999_000,
      maxEventsPerYear: 500,
      maxGuestsPerEvent: 10000,
      featuresJson: {
        matchmaking: true,
        giftGoals: true,
        customBranding: true,
        analyticsExport: true,
        prioritySupport: true,
      },
    },
  ];

  const seededPlans = new Map<string, { id: string }>();
  for (const plan of plans) {
    const saved = await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      update: {
        name: plan.name,
        description: plan.description,
        monthlyPricePaise: plan.monthlyPricePaise,
        annualPricePaise: plan.annualPricePaise,
        maxEventsPerYear: plan.maxEventsPerYear,
        maxGuestsPerEvent: plan.maxGuestsPerEvent,
        featuresJson: plan.featuresJson,
        isActive: true,
      },
      create: plan,
    });
    seededPlans.set(plan.code, saved);
  }

  // ===========================================================================
  // DEMO USERS (ORG STAFF, COUPLE, AND WEDDING GUESTS)
  // ===========================================================================
  const org1Owner = await upsertDemoUser({
    email: 'owner@royaludaipur.in',
    fullName: 'Ananya Rao',
    mobileNumber: '9100000001',
    passwordHash: demoPasswordHash,
  });
  const org1Admin = await upsertDemoUser({
    email: 'admin@royaludaipur.in',
    fullName: 'Vikramaditya Mehta',
    mobileNumber: '9100000002',
    passwordHash: demoPasswordHash,
  });
  const org1Manager = await upsertDemoUser({
    email: 'manager@royaludaipur.in',
    fullName: 'Kavya Deshmukh',
    mobileNumber: '9100000003',
    passwordHash: demoPasswordHash,
  });
  const org2Owner = await upsertDemoUser({
    email: 'owner@deccanheritage.in',
    fullName: 'Rohan Kulkarni',
    mobileNumber: '9100000004',
    passwordHash: demoPasswordHash,
  });
  const coupleUser = await upsertDemoUser({
    email: 'couple@aanyakabir.in',
    fullName: 'Aanya & Kabir',
    mobileNumber: '9100000005',
    passwordHash: demoPasswordHash,
  });

  const guestArjun = await upsertDemoUser({
    email: 'arjun.guest@wedora.in',
    fullName: 'Arjun Malhotra',
    mobileNumber: '9876543210',
    passwordHash: demoPasswordHash,
  });
  const guestMeera = await upsertDemoUser({
    email: 'meera.guest@wedora.in',
    fullName: 'Meera Kapoor',
    mobileNumber: '9876543211',
    passwordHash: demoPasswordHash,
  });
  const guestRhea = await upsertDemoUser({
    email: 'rhea.guest@wedora.in',
    fullName: 'Rhea Sen',
    mobileNumber: '9876543212',
    passwordHash: demoPasswordHash,
  });
  const guestIshaan = await upsertDemoUser({
    email: 'ishaan.guest@wedora.in',
    fullName: 'Ishaan Nair',
    mobileNumber: '9876543213',
    passwordHash: demoPasswordHash,
  });
  const guestZara = await upsertDemoUser({
    email: 'zara.guest@wedora.in',
    fullName: 'Zara Qureshi',
    mobileNumber: '9876543214',
    passwordHash: demoPasswordHash,
  });

  // ===========================================================================
  // ORGANISATIONS, STAFF & SUBSCRIPTIONS
  // ===========================================================================
  const orgRoyal = await prisma.organisation.upsert({
    where: { slug: 'royal-udaipur' },
    update: {
      name: 'Royal Udaipur Celebrations',
      status: 'ACTIVE',
      gatewayAccountId: 'acc_org_royal_udaipur',
      gatewayKycStatus: 'VERIFIED',
      deletedAt: null,
    },
    create: {
      name: 'Royal Udaipur Celebrations',
      slug: 'royal-udaipur',
      legalName: 'Royal Udaipur Bespoke Hospitality Pvt Ltd',
      gstin: '08AAACR5055K1Z5',
      supportEmail: 'concierge@royaludaipur.in',
      supportPhone: '+919100000001',
      status: 'ACTIVE',
      gatewayAccountId: 'acc_org_royal_udaipur',
      gatewayKycStatus: 'VERIFIED',
    },
  });

  const orgDeccan = await prisma.organisation.upsert({
    where: { slug: 'deccan-heritage' },
    update: {
      name: 'Deccan Heritage Weddings',
      status: 'ACTIVE',
      gatewayAccountId: 'acc_org_deccan_heritage',
      gatewayKycStatus: 'VERIFIED',
      deletedAt: null,
    },
    create: {
      name: 'Deccan Heritage Weddings',
      slug: 'deccan-heritage',
      legalName: 'Deccan Heritage Curations LLP',
      supportEmail: 'hello@deccanheritage.in',
      supportPhone: '+919100000004',
      status: 'ACTIVE',
      gatewayAccountId: 'acc_org_deccan_heritage',
      gatewayKycStatus: 'VERIFIED',
    },
  });

  const orgMemberships = [
    { orgId: orgRoyal.id, userId: org1Owner.id, role: 'ORG_OWNER' as const },
    { orgId: orgRoyal.id, userId: org1Admin.id, role: 'ORG_ADMIN' as const },
    { orgId: orgRoyal.id, userId: org1Manager.id, role: 'EVENT_MANAGER' as const },
    { orgId: orgDeccan.id, userId: org2Owner.id, role: 'ORG_OWNER' as const },
  ];

  for (const m of orgMemberships) {
    await prisma.organisationMember.upsert({
      where: {
        organisationId_userId: {
          organisationId: m.orgId,
          userId: m.userId,
        },
      },
      update: {
        role: m.role,
        status: 'ACTIVE',
        deletedAt: null,
        joinedAt: new Date(),
      },
      create: {
        organisationId: m.orgId,
        userId: m.userId,
        role: m.role,
        status: 'ACTIVE',
        invitedByUserId: superAdmin.id,
        joinedAt: new Date(),
      },
    });
  }

  const royalPlan = seededPlans.get('ROYAL')!;
  const starterPlan = seededPlans.get('STARTER')!;

  const orgRoyalSub = await prisma.subscription.findFirst({
    where: { organisationId: orgRoyal.id },
  });
  if (!orgRoyalSub) {
    await prisma.subscription.create({
      data: {
        organisationId: orgRoyal.id,
        planId: royalPlan.id,
        status: 'ACTIVE',
        billingCycle: 'ANNUAL',
        currentPeriodStart: new Date('2026-01-01T00:00:00.000Z'),
        currentPeriodEnd: new Date('2027-01-01T00:00:00.000Z'),
      },
    });
  }

  const orgDeccanSub = await prisma.subscription.findFirst({
    where: { organisationId: orgDeccan.id },
  });
  if (!orgDeccanSub) {
    await prisma.subscription.create({
      data: {
        organisationId: orgDeccan.id,
        planId: starterPlan.id,
        status: 'TRIAL',
        billingCycle: 'MONTHLY',
        currentPeriodStart: new Date('2026-11-15T00:00:00.000Z'),
        currentPeriodEnd: new Date('2026-12-15T00:00:00.000Z'),
      },
    });
  }

  // ===========================================================================
  // WEDDING EVENTS, ASSIGNMENTS & QR INVITATIONS
  // ===========================================================================
  const flagshipWedding = await prisma.event.upsert({
    where: { slug: 'aanya-kabir-royal-2026' },
    update: {
      organisationId: orgRoyal.id,
      title: 'Aanya & Kabir Royal Wedding',
      coupleNames: 'Aanya & Kabir',
      brideName: 'Aanya',
      groomName: 'Kabir',
      weddingDate: new Date('2026-12-18T11:30:00.000Z'),
      venueName: 'City Palace & Jagmandir',
      venueCity: 'Udaipur',
      coverImageUrl:
        'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=80',
      storyText:
        'Join us across the waters of Lake Pichola for three days of music, mehendi, pheras, and warm connections.',
      status: 'PUBLISHED',
      matchmakingEnabled: true,
      giftsEnabled: true,
      coupleBeneficiaryAccountId: 'acc_sbx_aanya_kabir',
      platformFeeBps: 200,
      deletedAt: null,
    },
    create: {
      organisationId: orgRoyal.id,
      slug: 'aanya-kabir-royal-2026',
      title: 'Aanya & Kabir Royal Wedding',
      coupleNames: 'Aanya & Kabir',
      brideName: 'Aanya',
      groomName: 'Kabir',
      weddingDate: new Date('2026-12-18T11:30:00.000Z'),
      venueName: 'City Palace & Jagmandir',
      venueCity: 'Udaipur',
      coverImageUrl:
        'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=80',
      storyText:
        'Join us across the waters of Lake Pichola for three days of music, mehendi, pheras, and warm connections.',
      status: 'PUBLISHED',
      matchmakingEnabled: true,
      giftsEnabled: true,
      coupleBeneficiaryAccountId: 'acc_sbx_aanya_kabir',
      platformFeeBps: 200,
    },
  });

  await prisma.event.upsert({
    where: { slug: 'aanya-kabir-sangeet-draft-2026' },
    update: {
      organisationId: orgRoyal.id,
      status: 'DRAFT',
      deletedAt: null,
    },
    create: {
      organisationId: orgRoyal.id,
      slug: 'aanya-kabir-sangeet-draft-2026',
      title: 'Sangeet & Mehendi Preview Night',
      coupleNames: 'Aanya & Kabir',
      weddingDate: new Date('2026-12-17T18:00:00.000Z'),
      venueName: 'Zenana Mahal Courtyard',
      venueCity: 'Udaipur',
      status: 'DRAFT',
      matchmakingEnabled: true,
      giftsEnabled: true,
      coupleBeneficiaryAccountId: 'acc_sbx_aanya_kabir',
      platformFeeBps: 200,
    },
  });

  const deccanWedding = await prisma.event.upsert({
    where: { slug: 'zara-sid-falaknuma-2026' },
    update: {
      organisationId: orgDeccan.id,
      status: 'PUBLISHED',
      deletedAt: null,
    },
    create: {
      organisationId: orgDeccan.id,
      slug: 'zara-sid-falaknuma-2026',
      title: 'Zara & Siddharth Palace Wedding',
      coupleNames: 'Zara & Siddharth',
      brideName: 'Zara',
      groomName: 'Siddharth',
      weddingDate: new Date('2026-12-27T13:00:00.000Z'),
      venueName: 'Taj Falaknuma Palace',
      venueCity: 'Hyderabad',
      coverImageUrl:
        'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
      storyText: 'An evening of Hyderabadi Nizami hospitality and celebration.',
      status: 'PUBLISHED',
      matchmakingEnabled: true,
      giftsEnabled: true,
      coupleBeneficiaryAccountId: 'acc_sbx_zara_sid',
      platformFeeBps: 200,
    },
  });

  const eventAssignments = [
    {
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: org1Manager.id,
      role: 'EVENT_MANAGER' as const,
    },
    {
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: coupleUser.id,
      role: 'COUPLE' as const,
    },
  ];

  for (const a of eventAssignments) {
    await prisma.eventMember.upsert({
      where: {
        eventId_userId_role: {
          eventId: a.eventId,
          userId: a.userId,
          role: a.role,
        },
      },
      update: {},
      create: {
        organisationId: a.orgId,
        eventId: a.eventId,
        userId: a.userId,
        role: a.role,
        assignedByUserId: org1Owner.id,
      },
    });
  }

  const invitations = [
    {
      token: 'wedora_royal_vip_invite_2026_01',
      label: 'Royal Palace VIP Family Invite',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      maxUses: null,
      usesCount: 4,
      createdByUserId: org1Manager.id,
    },
    {
      token: 'wedora_sangeet_friends_2026_02',
      label: 'Friends & Sangeet Entry Pass',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      maxUses: 250,
      usesCount: 0,
      createdByUserId: org1Manager.id,
    },
    {
      token: 'wedora_deccan_heritage_2026_03',
      label: 'Falaknuma Palace Guest Pass',
      orgId: orgDeccan.id,
      eventId: deccanWedding.id,
      maxUses: 300,
      usesCount: 1,
      createdByUserId: org2Owner.id,
    },
  ];

  const savedInvitations = new Map<string, { id: string }>();
  for (const inv of invitations) {
    const saved = await prisma.eventInvitation.upsert({
      where: { token: inv.token },
      update: {
        isActive: true,
        label: inv.label,
        maxUses: inv.maxUses,
      },
      create: {
        organisationId: inv.orgId,
        eventId: inv.eventId,
        token: inv.token,
        label: inv.label,
        qrImageUrl: `/api/v1/events/${inv.eventId}/invitations/${inv.token}/qr`,
        maxUses: inv.maxUses,
        usesCount: inv.usesCount,
        isActive: true,
        createdByUserId: inv.createdByUserId,
      },
    });
    savedInvitations.set(inv.token, saved);
  }

  const vipInvite = savedInvitations.get('wedora_royal_vip_invite_2026_01')!;
  const deccanInvite = savedInvitations.get('wedora_deccan_heritage_2026_03')!;

  // ===========================================================================
  // EVENT GUESTS & 18+ CONNECT PROFILES, LIKES, MATCH & CHAT
  // ===========================================================================
  const guestSpecs = [
    {
      key: 'arjun',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: guestArjun.id,
      invitationId: vipInvite.id,
      guestSide: 'GROOM' as const,
      displayName: 'Arjun Malhotra',
      age: 28,
      gender: 'MAN' as const,
      lookingFor: 'WOMEN' as const,
      city: 'Bengaluru',
      occupation: 'Product Architect',
      bio: 'Best friend of the groom. Coffee snob, acoustic guitarist, and excited for Udaipur sunset melodies.',
      interests: ['Live Music', 'Specialty Coffee', 'Hiking', 'Photography'],
      photo:
        'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
    },
    {
      key: 'meera',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: guestMeera.id,
      invitationId: vipInvite.id,
      guestSide: 'BRIDE' as const,
      displayName: 'Meera Kapoor',
      age: 26,
      gender: 'WOMAN' as const,
      lookingFor: 'MEN' as const,
      city: 'Mumbai',
      occupation: 'Architectural Interior Designer',
      bio: 'Bride squad! Obsessed with heritage courtyard architecture, vinyl records, and Rajasthani thalis.',
      interests: ['Architecture', 'Jazz', 'Travel', 'Foodie'],
      photo:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    },
    {
      key: 'rhea',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: guestRhea.id,
      invitationId: vipInvite.id,
      guestSide: 'FRIENDS' as const,
      displayName: 'Rhea Sen',
      age: 27,
      gender: 'WOMAN' as const,
      lookingFor: 'EVERYONE' as const,
      city: 'New Delhi',
      occupation: 'Documentary Filmmaker',
      bio: 'Always chasing golden hour light and planning the sangeet flash mob.',
      interests: ['Cinema', 'Art Galleries', 'Artisan Tea', 'Dancing'],
      photo:
        'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
    },
    {
      key: 'ishaan',
      orgId: orgRoyal.id,
      eventId: flagshipWedding.id,
      userId: guestIshaan.id,
      invitationId: vipInvite.id,
      guestSide: 'BOTH' as const,
      displayName: 'Ishaan Nair',
      age: 29,
      gender: 'MAN' as const,
      lookingFor: 'EVERYONE' as const,
      city: 'Mumbai',
      occupation: 'Fintech Strategy Lead',
      bio: 'Runner, filter-kaapi loyalist, and always first on the sangeet dhol floor.',
      interests: ['Marathons', 'Standup Comedy', 'Sailing', 'Cooking'],
      photo:
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    },
    {
      key: 'zara',
      orgId: orgDeccan.id,
      eventId: deccanWedding.id,
      userId: guestZara.id,
      invitationId: deccanInvite.id,
      guestSide: 'BRIDE' as const,
      displayName: 'Zara Qureshi',
      age: 27,
      gender: 'WOMAN' as const,
      lookingFor: 'MEN' as const,
      city: 'Hyderabad',
      occupation: 'Curator',
      bio: 'Attending Zara & Siddharth at Taj Falaknuma.',
      interests: ['History', 'Calligraphy'],
      photo:
        'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const savedEventGuests = new Map<string, { id: string }>();
  for (const spec of guestSpecs) {
    const eg = await prisma.eventGuest.upsert({
      where: {
        eventId_userId: {
          eventId: spec.eventId,
          userId: spec.userId,
        },
      },
      update: {
        rsvpStatus: 'JOINED',
        guestSide: spec.guestSide,
        matchmakingOptIn: true,
        ageVerified18Plus: true,
        matchmakingConsentAt: new Date(),
        status: 'ACTIVE',
        deletedAt: null,
      },
      create: {
        organisationId: spec.orgId,
        eventId: spec.eventId,
        userId: spec.userId,
        invitationId: spec.invitationId,
        role: 'GUEST',
        rsvpStatus: 'JOINED',
        guestSide: spec.guestSide,
        matchmakingOptIn: true,
        matchmakingConsentAt: new Date(),
        ageVerified18Plus: true,
        status: 'ACTIVE',
      },
    });
    savedEventGuests.set(spec.key, eg);

    await prisma.guestProfile.upsert({
      where: { eventGuestId: eg.id },
      update: {
        displayName: spec.displayName,
        age: spec.age,
        gender: spec.gender,
        lookingFor: spec.lookingFor,
        bio: spec.bio,
        city: spec.city,
        occupation: spec.occupation,
        interests: spec.interests,
        photosJson: [spec.photo],
        preferredMinAge: 23,
        preferredMaxAge: 34,
        preferredSides: [],
        showInDiscovery: true,
        showAge: true,
        isProfileComplete: true,
        deletedAt: null,
      },
      create: {
        organisationId: spec.orgId,
        eventId: spec.eventId,
        eventGuestId: eg.id,
        displayName: spec.displayName,
        age: spec.age,
        gender: spec.gender,
        lookingFor: spec.lookingFor,
        bio: spec.bio,
        city: spec.city,
        occupation: spec.occupation,
        interests: spec.interests,
        photosJson: [spec.photo],
        preferredMinAge: 23,
        preferredMaxAge: 34,
        preferredSides: [],
        showInDiscovery: true,
        showAge: true,
        isProfileComplete: true,
      },
    });
  }

  const arjunEg = savedEventGuests.get('arjun')!;
  const meeraEg = savedEventGuests.get('meera')!;
  const rheaEg = savedEventGuests.get('rhea')!;

  // Mutual Like + Match + Conversation between Arjun and Meera, plus incoming Like from Rhea -> Arjun
  for (const [fromId, toId] of [
    [arjunEg.id, meeraEg.id],
    [meeraEg.id, arjunEg.id],
    [rheaEg.id, arjunEg.id],
  ] as const) {
    await prisma.like.upsert({
      where: {
        eventId_fromEventGuestId_toEventGuestId: {
          eventId: flagshipWedding.id,
          fromEventGuestId: fromId,
          toEventGuestId: toId,
        },
      },
      update: { action: 'LIKE' },
      create: {
        organisationId: orgRoyal.id,
        eventId: flagshipWedding.id,
        fromEventGuestId: fromId,
        toEventGuestId: toId,
        action: 'LIKE',
      },
    });
  }

  const [canonicalA, canonicalB] = [arjunEg.id, meeraEg.id].sort();
  const seededMatch = await prisma.match.upsert({
    where: {
      eventId_guestAId_guestBId: {
        eventId: flagshipWedding.id,
        guestAId: canonicalA,
        guestBId: canonicalB,
      },
    },
    update: { status: 'ACTIVE' },
    create: {
      organisationId: orgRoyal.id,
      eventId: flagshipWedding.id,
      guestAId: canonicalA,
      guestBId: canonicalB,
      status: 'ACTIVE',
    },
  });

  const seededConv = await prisma.conversation.upsert({
    where: { matchId: seededMatch.id },
    update: {},
    create: {
      organisationId: orgRoyal.id,
      eventId: flagshipWedding.id,
      matchId: seededMatch.id,
      lastMessageAt: new Date(),
      lastMessagePreview: 'See you near the sunset boat jetty at 5 PM?',
    },
  });

  const msgCount = await prisma.message.count({
    where: { conversationId: seededConv.id },
  });
  if (msgCount === 0) {
    await prisma.message.createMany({
      data: [
        {
          organisationId: orgRoyal.id,
          eventId: flagshipWedding.id,
          conversationId: seededConv.id,
          senderEventGuestId: meeraEg.id,
          messageType: 'TEXT',
          body: 'Hey Arjun! Loved your solo acoustic rehearsal by the courtyard earlier.',
        },
        {
          organisationId: orgRoyal.id,
          eventId: flagshipWedding.id,
          conversationId: seededConv.id,
          senderEventGuestId: arjunEg.id,
          messageType: 'TEXT',
          body: 'Thank you Meera! See you near the sunset boat jetty at 5 PM?',
        },
      ],
    });
  }

  // ===========================================================================
  // WEDORA DREAMS: GIFT GOALS, SETTLED CONTRIBUTIONS, RECEIPT & LEDGER
  // ===========================================================================
  const goalSpecs = [
    {
      key: 'switzerland',
      title: 'Switzerland Alpine Honeymoon',
      description:
        'Panoramic Glacier Express train rides, Zermatt mountain chalets, and lakeside dinners in Lucerne.',
      category: 'Honeymoon',
      coverImageUrl:
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1000&q=80',
      targetAmountPaise: 30_000_000, // ₹3,00,000
      collectedAmountPaise: 1_100_000, // ₹11,000
      visibility: 'PUBLIC' as const,
      isPublished: true,
      sortOrder: 0,
    },
    {
      key: 'kitchen',
      title: 'First Home Espresso & Kitchen Studio',
      description:
        'Building our dream Sunday brunch corner with an Italian espresso machine and artisanal dinnerware.',
      category: 'First Home',
      coverImageUrl:
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80',
      targetAmountPaise: 15_000_000, // ₹1,50,000
      collectedAmountPaise: 510_000, // ₹5,100
      visibility: 'PUBLIC' as const,
      isPublished: true,
      sortOrder: 1,
    },
    {
      key: 'kyoto',
      title: 'Kyoto Cultural & Culinary Retreat',
      description:
        'Traditional ryokan stay, matcha tea ceremonies, and autumn foliage walks in Arashiyama.',
      category: 'Travel',
      coverImageUrl:
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=80',
      targetAmountPaise: 20_000_000, // ₹2,00,000
      collectedAmountPaise: 0,
      visibility: 'PUBLIC' as const,
      isPublished: true,
      sortOrder: 2,
    },
    {
      key: 'private_gold',
      title: 'Family Heritage Heirloom Reserve',
      description: 'Private family-only milestone fund (hidden from general guests).',
      category: 'Family',
      coverImageUrl: null,
      targetAmountPaise: 10_000_000, // ₹1,00,000
      collectedAmountPaise: 0,
      visibility: 'PRIVATE' as const,
      isPublished: false,
      sortOrder: 3,
    },
  ];

  const savedGoals = new Map<string, { id: string }>();
  for (const gs of goalSpecs) {
    let existing = await prisma.giftGoal.findFirst({
      where: { eventId: flagshipWedding.id, title: gs.title, deletedAt: null },
    });
    if (!existing) {
      existing = await prisma.giftGoal.create({
        data: {
          organisationId: orgRoyal.id,
          eventId: flagshipWedding.id,
          createdByUserId: coupleUser.id,
          title: gs.title,
          description: gs.description,
          category: gs.category,
          coverImageUrl: gs.coverImageUrl,
          targetAmountPaise: gs.targetAmountPaise,
          collectedAmountPaise: gs.collectedAmountPaise,
          currency: 'INR',
          visibility: gs.visibility,
          isPublished: gs.isPublished,
          publishedAt: gs.isPublished ? new Date() : null,
          sortOrder: gs.sortOrder,
          isCompleted: gs.collectedAmountPaise >= gs.targetAmountPaise,
        },
      });
    }
    savedGoals.set(gs.key, existing);
  }

  const seededContributions = [
    {
      idempotencyKey: 'seed_contrib_arjun_swiss_01',
      receiptNumber: 'WDR-2026-DEMO01',
      gatewayOrderId: 'order_sbx_seed_demo_01',
      gatewayPaymentId: 'pay_sbx_seed_demo_01',
      gatewayTransferId: 'trf_sbx_seed_demo_01',
      gatewayEventId: 'evt_sbx_seed_capture_01',
      goalId: savedGoals.get('switzerland')!.id,
      userId: guestArjun.id,
      eventGuestId: arjunEg.id,
      contributorName: 'Arjun Malhotra',
      contributorEmail: 'arjun.guest@wedora.in',
      message: 'Wishing you unforgettable sunsets across Zermatt and Lake Pichola!',
      isAnonymous: false,
      grossAmountPaise: 1_100_000, // ₹11,000
      platformFeePaise: 22_000, // 2%
      gatewayFeePaise: 25_960,
      netBeneficiaryPaise: 1_078_000,
    },
    {
      idempotencyKey: 'seed_contrib_meera_kitchen_02',
      receiptNumber: 'WDR-2026-DEMO02',
      gatewayOrderId: 'order_sbx_seed_demo_02',
      gatewayPaymentId: 'pay_sbx_seed_demo_02',
      gatewayTransferId: 'trf_sbx_seed_demo_02',
      gatewayEventId: 'evt_sbx_seed_capture_02',
      goalId: savedGoals.get('kitchen')!.id,
      userId: guestMeera.id,
      eventGuestId: meeraEg.id,
      contributorName: 'Meera Kapoor',
      contributorEmail: 'meera.guest@wedora.in',
      message: 'Here is to endless Sunday mornings and filter coffee together!',
      isAnonymous: false,
      grossAmountPaise: 510_000, // ₹5,100
      platformFeePaise: 10_200, // 2%
      gatewayFeePaise: 12_036,
      netBeneficiaryPaise: 499_800,
    },
  ];

  for (const sc of seededContributions) {
    const existing = await prisma.contribution.findUnique({
      where: { idempotencyKey: sc.idempotencyKey },
    });
    if (!existing) {
      const createdContrib = await prisma.contribution.create({
        data: {
          organisationId: orgRoyal.id,
          eventId: flagshipWedding.id,
          giftGoalId: sc.goalId,
          contributorUserId: sc.userId,
          contributorEventGuestId: sc.eventGuestId,
          contributorName: sc.contributorName,
          contributorEmail: sc.contributorEmail,
          message: sc.message,
          isMessagePublic: true,
          isAnonymous: sc.isAnonymous,
          grossAmountPaise: sc.grossAmountPaise,
          platformFeePaise: sc.platformFeePaise,
          gatewayFeePaise: sc.gatewayFeePaise,
          netBeneficiaryPaise: sc.netBeneficiaryPaise,
          refundedAmountPaise: 0,
          currency: 'INR',
          status: 'CAPTURED',
          receiptNumber: sc.receiptNumber,
          idempotencyKey: sc.idempotencyKey,
        },
      });

      await prisma.contribution.update({
        where: { id: createdContrib.id },
        data: {
          receiptUrl: `/guest/events/${flagshipWedding.id}/gifts/receipts/${createdContrib.id}`,
        },
      });

      const createdPayment = await prisma.payment.create({
        data: {
          organisationId: orgRoyal.id,
          eventId: flagshipWedding.id,
          contributionId: createdContrib.id,
          gateway: 'RAZORPAY',
          gatewayOrderId: sc.gatewayOrderId,
          gatewayPaymentId: sc.gatewayPaymentId,
          gatewayTransferId: sc.gatewayTransferId,
          amountPaise: sc.grossAmountPaise,
          refundedAmountPaise: 0,
          currency: 'INR',
          status: 'CAPTURED',
          verifiedAt: new Date(),
        },
      });

      await prisma.paymentWebhookEvent.upsert({
        where: { gatewayEventId: sc.gatewayEventId },
        update: {},
        create: {
          gateway: 'RAZORPAY',
          gatewayEventId: sc.gatewayEventId,
          eventType: 'payment.captured',
          signatureValid: true,
          payload: { seeded: true, orderId: sc.gatewayOrderId },
          processedAt: new Date(),
        },
      });

      await prisma.paymentLedgerEntry.createMany({
        data: [
          {
            organisationId: orgRoyal.id,
            eventId: flagshipWedding.id,
            paymentId: createdPayment.id,
            contributionId: createdContrib.id,
            entryType: 'GROSS_CAPTURE',
            direction: 'CREDIT',
            amountPaise: sc.grossAmountPaise,
            accountBucket: 'GATEWAY_ESCROW',
            gatewayReferenceId: sc.gatewayPaymentId,
            description: `Captured contribution ${sc.receiptNumber}`,
          },
          {
            organisationId: orgRoyal.id,
            eventId: flagshipWedding.id,
            paymentId: createdPayment.id,
            contributionId: createdContrib.id,
            entryType: 'GATEWAY_FEE',
            direction: 'DEBIT',
            amountPaise: sc.gatewayFeePaise,
            accountBucket: 'GATEWAY_COST',
            gatewayReferenceId: sc.gatewayPaymentId,
            description: `Acquiring fee for ${sc.receiptNumber}`,
          },
          {
            organisationId: orgRoyal.id,
            eventId: flagshipWedding.id,
            paymentId: createdPayment.id,
            contributionId: createdContrib.id,
            entryType: 'PLATFORM_FEE',
            direction: 'DEBIT',
            amountPaise: sc.platformFeePaise,
            accountBucket: 'PLATFORM_REVENUE',
            gatewayReferenceId: sc.gatewayOrderId,
            description: `Wedora SaaS fee for ${sc.receiptNumber}`,
          },
          {
            organisationId: orgRoyal.id,
            eventId: flagshipWedding.id,
            paymentId: createdPayment.id,
            contributionId: createdContrib.id,
            entryType: 'BENEFICIARY_SETTLEMENT',
            direction: 'DEBIT',
            amountPaise: sc.netBeneficiaryPaise,
            accountBucket: 'COUPLE_BENEFICIARY',
            gatewayReferenceId: sc.gatewayTransferId,
            description: `Direct beneficiary settlement for ${sc.receiptNumber}`,
          },
        ],
      });
    }
  }

  const existingAuditCount = await prisma.auditLog.count({
    where: { organisationId: orgRoyal.id },
  });
  if (existingAuditCount === 0) {
    await prisma.auditLog.create({
      data: {
        organisationId: orgRoyal.id,
        eventId: flagshipWedding.id,
        actorUserId: superAdmin.id,
        actorRole: 'SUPER_ADMIN',
        action: 'DEMO_ENVIRONMENT_SEEDED',
        entityType: 'Event',
        entityId: flagshipWedding.id,
        metadataJson: {
          seededInvitations: invitations.map((i) => i.token),
        },
      },
    });
  }

  console.info(`Seeded Super Admin (${adminEmail}) + ${plans.length} subscription plans.`);
  if (!configuredPassword) {
    console.info(`Generated initial one-time Super Admin password: ${generatedPassword}`);
  }
  console.info('Seeded Wedora showcase data:');
  console.info(`- Organisations: ${orgRoyal.name}, ${orgDeccan.name}`);
  console.info(`- Flagship Event ID: ${flagshipWedding.id} (${flagshipWedding.title})`);
  console.info(
    `- Staff / Couple Demo Logins (password: ${demoPasswordPlain}): owner@royaludaipur.in, admin@royaludaipur.in, manager@royaludaipur.in, couple@aanyakabir.in`,
  );
  console.info(
    '- Guest OTP Demo Mobiles: +91 9876543210 (Arjun), +91 9876543211 (Meera), +91 9876543212 (Rhea), +91 9876543213 (Ishaan)',
  );
  console.info(
    '- QR Join URLs: http://localhost:3000/join/wedora_royal_vip_invite_2026_01 | http://localhost:3000/join/wedora_sangeet_friends_2026_02',
  );
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
