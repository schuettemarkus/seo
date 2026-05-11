/**
 * Seed script: Creates 2 agencies, 4 clients each, realistic dummy data, 1 super-admin.
 * Idempotent — running twice produces the same state.
 *
 * Usage: pnpm seed
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { sql } from 'drizzle-orm';
import {
  agencies,
  users,
  clients,
  superAdmins,
  budgetState,
  dataSnapshots,
  insights,
  auditLog,
} from '@seo-platform/db';

const connectionString = process.env.SUPABASE_DB_URL;
if (!connectionString) {
  throw new Error('SUPABASE_DB_URL is required for seeding');
}

const client = postgres(connectionString, { prepare: false });
const db = drizzle(client);

/* ───── Fixed UUIDs for idempotency ───── */

const AGENCY_IDS = {
  gbDigital: '10000000-0000-0000-0000-000000000001',
  acmeDigital: '10000000-0000-0000-0000-000000000002',
} as const;

const USER_IDS = {
  gbOwner: '20000000-0000-0000-0000-000000000001',
  gbStrategist: '20000000-0000-0000-0000-000000000002',
  acmeOwner: '20000000-0000-0000-0000-000000000003',
  acmeStrategist: '20000000-0000-0000-0000-000000000004',
} as const;

const AUTH_IDS = {
  gbOwner: '30000000-0000-0000-0000-000000000001',
  gbStrategist: '30000000-0000-0000-0000-000000000002',
  acmeOwner: '30000000-0000-0000-0000-000000000003',
  acmeStrategist: '30000000-0000-0000-0000-000000000004',
  superAdmin: '30000000-0000-0000-0000-000000000099',
} as const;

const CLIENT_IDS = {
  // GB Digital clients (real)
  garitBoothe: '40000000-0000-0000-0000-000000000001',
  fairFigure: '40000000-0000-0000-0000-000000000002',
  woopra: '40000000-0000-0000-0000-000000000003',
  creditSuite: '40000000-0000-0000-0000-000000000004',
  // Acme Digital clients (demo)
  fitnessApp: '40000000-0000-0000-0000-000000000005',
  saasProduct: '40000000-0000-0000-0000-000000000006',
  lawFirm: '40000000-0000-0000-0000-000000000007',
  restaurant: '40000000-0000-0000-0000-000000000008',
} as const;

const SUPER_ADMIN_ID = '50000000-0000-0000-0000-000000000001';

async function seed() {
  // eslint-disable-next-line no-console
  console.log('Seeding database...');

  // Clean existing seed data (idempotent)
  await db.execute(sql`
    DELETE FROM public.audit_log WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.insights WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.data_snapshots WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.clients WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.invitations WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.users WHERE agency_id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.agencies WHERE id IN (${AGENCY_IDS.gbDigital}, ${AGENCY_IDS.acmeDigital});
    DELETE FROM public.super_admins WHERE id = ${SUPER_ADMIN_ID};
    DELETE FROM public.budget_state;
  `);

  // ═══════ Agencies ═══════
  await db.insert(agencies).values([
    {
      id: AGENCY_IDS.gbDigital,
      name: 'Garit Boothe Digital LLC',
      brandColor: '239 84% 67%',
      senderEmail: 'reports@garitboothe.com',
      senderDomain: 'garitboothe.com',
      plan: 'growth',
      planSeats: 10,
    },
    {
      id: AGENCY_IDS.acmeDigital,
      name: 'Acme Digital',
      brandColor: '250 84% 54%',
      senderEmail: 'hello@acme-digital.com',
      senderDomain: 'acme-digital.com',
      plan: 'starter',
      planSeats: 5,
    },
  ]);

  // ═══════ Users ═══════
  await db.insert(users).values([
    {
      id: USER_IDS.gbOwner,
      authId: AUTH_IDS.gbOwner,
      agencyId: AGENCY_IDS.gbDigital,
      email: 'garit@garitboothe.com',
      name: 'Garit Boothe',
      role: 'owner',
    },
    {
      id: USER_IDS.gbStrategist,
      authId: AUTH_IDS.gbStrategist,
      agencyId: AGENCY_IDS.gbDigital,
      email: 'strategist@garitboothe.com',
      name: 'SEO Strategist',
      role: 'strategist',
    },
    {
      id: USER_IDS.acmeOwner,
      authId: AUTH_IDS.acmeOwner,
      agencyId: AGENCY_IDS.acmeDigital,
      email: 'owner@acme-digital.com',
      name: 'Alex Rivera',
      role: 'owner',
    },
    {
      id: USER_IDS.acmeStrategist,
      authId: AUTH_IDS.acmeStrategist,
      agencyId: AGENCY_IDS.acmeDigital,
      email: 'strategist@acme-digital.com',
      name: 'Jordan Lee',
      role: 'strategist',
    },
  ]);

  // ═══════ Super Admin ═══════
  await db.insert(superAdmins).values({
    id: SUPER_ADMIN_ID,
    authId: AUTH_IDS.superAdmin,
    email: 'admin@seo-platform.com',
  });

  // ═══════ Clients ═══════
  await db.insert(clients).values([
    // GB Digital clients (real)
    {
      id: CLIENT_IDS.garitBoothe,
      agencyId: AGENCY_IDS.gbDigital,
      name: 'Garit Boothe Digital',
      domain: 'garitboothe.com',
      brandRegex: 'garit|boothe|gb digital',
      planTier: 'pro',
    },
    {
      id: CLIENT_IDS.fairFigure,
      agencyId: AGENCY_IDS.gbDigital,
      name: 'FairFigure',
      domain: 'fairfigure.com',
      brandRegex: 'fairfigure|fair figure',
      planTier: 'pro',
    },
    {
      id: CLIENT_IDS.woopra,
      agencyId: AGENCY_IDS.gbDigital,
      name: 'Woopra',
      domain: 'woopra.com',
      brandRegex: 'woopra',
      planTier: 'standard',
    },
    {
      id: CLIENT_IDS.creditSuite,
      agencyId: AGENCY_IDS.gbDigital,
      name: 'Credit Suite',
      domain: 'creditsuite.com',
      brandRegex: 'credit suite|creditsuite',
      planTier: 'standard',
    },
    // Acme Digital clients
    {
      id: CLIENT_IDS.fitnessApp,
      agencyId: AGENCY_IDS.acmeDigital,
      name: 'FitTrack Pro',
      domain: 'fittrackpro.com',
      brandRegex: 'fittrack',
      planTier: 'standard',
    },
    {
      id: CLIENT_IDS.saasProduct,
      agencyId: AGENCY_IDS.acmeDigital,
      name: 'CloudDocs',
      domain: 'clouddocs.io',
      brandRegex: 'clouddocs',
      planTier: 'pro',
    },
    {
      id: CLIENT_IDS.lawFirm,
      agencyId: AGENCY_IDS.acmeDigital,
      name: 'Sterling & Associates',
      domain: 'sterlinglaw.com',
      brandRegex: 'sterling|sterling law',
      planTier: 'standard',
    },
    {
      id: CLIENT_IDS.restaurant,
      agencyId: AGENCY_IDS.acmeDigital,
      name: 'Harvest Kitchen',
      domain: 'harvestkitchen.co',
      brandRegex: 'harvest kitchen',
      planTier: 'standard',
    },
  ]);

  // ═══════ Realistic data snapshots ═══════
  const now = new Date();
  const snapshotValues = [];
  const allClientIds = Object.values(CLIENT_IDS);
  const allAgencyIds = [
    ...Array(4).fill(AGENCY_IDS.gbDigital),
    ...Array(4).fill(AGENCY_IDS.acmeDigital),
  ];

  for (let dayOffset = 0; dayOffset < 90; dayOffset++) {
    const date = new Date(now);
    date.setDate(date.getDate() - dayOffset);

    for (let i = 0; i < allClientIds.length; i++) {
      const clientId = allClientIds[i]!;
      const agencyId = allAgencyIds[i]!;
      const baseTraffic = 500 + Math.floor(Math.random() * 2000);
      const weekendFactor = [0, 6].includes(date.getDay()) ? 0.6 : 1;

      snapshotValues.push({
        clientId,
        agencyId,
        date,
        source: 'ga4' as const,
        metrics: {
          sessions: Math.floor(baseTraffic * weekendFactor),
          users: Math.floor(baseTraffic * 0.75 * weekendFactor),
          pageviews: Math.floor(baseTraffic * 2.3 * weekendFactor),
          bounceRate: 35 + Math.random() * 25,
          avgSessionDuration: 90 + Math.random() * 120,
          organicSessions: Math.floor(baseTraffic * 0.55 * weekendFactor),
          aiReferralSessions: Math.floor(baseTraffic * 0.03 * weekendFactor),
          topPages: ['/blog', '/pricing', '/about', '/contact'],
          conversions: Math.floor(baseTraffic * 0.02 * weekendFactor),
        },
      });

      snapshotValues.push({
        clientId,
        agencyId,
        date,
        source: 'gsc' as const,
        metrics: {
          clicks: Math.floor(baseTraffic * 0.4 * weekendFactor),
          impressions: Math.floor(baseTraffic * 15 * weekendFactor),
          ctr: 2.5 + Math.random() * 3,
          avgPosition: 12 + Math.random() * 20,
          topQueries: [
            { query: 'seo tools', clicks: 45, impressions: 1200, position: 8.2 },
            { query: 'ai seo', clicks: 32, impressions: 890, position: 12.5 },
            { query: 'website analytics', clicks: 28, impressions: 750, position: 15.1 },
          ],
        },
      });
    }
  }

  // Insert in batches
  const batchSize = 200;
  for (let i = 0; i < snapshotValues.length; i += batchSize) {
    await db.insert(dataSnapshots).values(snapshotValues.slice(i, i + batchSize));
  }

  // ═══════ Sample insights ═══════
  const insightValues = [];
  for (let i = 0; i < allClientIds.length; i++) {
    const clientId = allClientIds[i]!;
    const agencyId = allAgencyIds[i]!;

    insightValues.push(
      {
        clientId,
        agencyId,
        title: 'Traffic anomaly detected: 15% drop in organic sessions',
        description: 'Organic sessions dropped 15% week-over-week. This correlates with a Google core update deployed 3 days ago.',
        severity: 'high' as const,
        impact: 8,
        effort: 3,
        sourceAnalyzer: 'anomaly_detector',
        status: 'new' as const,
      },
      {
        clientId,
        agencyId,
        title: '12 striking-distance queries found (positions 11-20)',
        description: 'These queries are close to page 1 and could be pushed up with targeted content optimization.',
        severity: 'medium' as const,
        impact: 7,
        effort: 4,
        sourceAnalyzer: 'striking_distance',
        status: 'new' as const,
      },
      {
        clientId,
        agencyId,
        title: 'Low CTR on high-impression pages',
        description: '5 pages have >1000 impressions/day but CTR below 1%. Title and meta description rewrites recommended.',
        severity: 'medium' as const,
        impact: 6,
        effort: 2,
        sourceAnalyzer: 'low_ctr',
        status: 'new' as const,
      },
    );
  }
  await db.insert(insights).values(insightValues);

  // ═══════ Budget state ═══════
  await db.insert(budgetState).values({
    lastNotifiedThreshold: 0,
    resetOn: 'never',
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete!');
  console.log(`  - 2 agencies (Garit Boothe Digital LLC, Acme Digital)`);
  console.log(`  - 4 users (2 per agency)`);
  console.log(`  - 8 clients (4 per agency)`);
  console.log(`  - ${snapshotValues.length} data snapshots (90 days × 8 clients × 2 sources)`);
  console.log(`  - ${insightValues.length} insights`);
  console.log(`  - 1 super admin`);

  await client.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
