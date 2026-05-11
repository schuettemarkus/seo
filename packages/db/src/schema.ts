import {
  pgTable,
  uuid,
  text,
  timestamp,
  varchar,
  integer,
  boolean,
  jsonb,
  real,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

/* ───── Enums ───── */

export const userRoleEnum = pgEnum('user_role', [
  'owner',
  'admin',
  'strategist',
  'view_only',
]);

export const dataSourceTypeEnum = pgEnum('data_source_type', [
  'ga4',
  'gsc',
  'bigquery',
  'cloudflare_logpush',
  'file_upload',
  'edge_script',
]);

export const dataSourceStatusEnum = pgEnum('data_source_status', [
  'active',
  'error',
  'disconnected',
  'pending',
]);

export const insightStatusEnum = pgEnum('insight_status', [
  'new',
  'seen',
  'actioned',
  'dismissed',
]);

export const insightSeverityEnum = pgEnum('insight_severity', [
  'critical',
  'high',
  'medium',
  'low',
  'info',
]);

export const clientPlanTierEnum = pgEnum('client_plan_tier', [
  'standard',
  'pro',
]);

export const agencyPlanEnum = pgEnum('agency_plan', [
  'starter',
  'growth',
  'enterprise',
]);

export const budgetResetEnum = pgEnum('budget_reset', [
  'never',
  'monthly',
  'daily',
]);

export const algoUpdateTypeEnum = pgEnum('algo_update_type', [
  'core',
  'spam',
  'helpful_content',
  'product_review',
  'link_spam',
  'other',
]);

/* ───── Tables ───── */

export const agencies = pgTable('agencies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  logoUrl: text('logo_url'),
  brandColor: varchar('brand_color', { length: 50 }).default('239 84% 67%'),
  senderEmail: varchar('sender_email', { length: 255 }),
  senderDomain: varchar('sender_domain', { length: 255 }),
  plan: agencyPlanEnum('plan').default('starter').notNull(),
  planSeats: integer('plan_seats').default(5).notNull(),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authId: uuid('auth_id').notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }),
    role: userRoleEnum('role').default('strategist').notNull(),
    avatarUrl: text('avatar_url'),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('users_auth_id_idx').on(table.authId),
    index('users_agency_id_idx').on(table.agencyId),
  ],
);

export const superAdmins = pgTable('super_admins', {
  id: uuid('id').primaryKey().defaultRandom(),
  authId: uuid('auth_id').notNull().unique(),
  email: varchar('email', { length: 255 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const clients = pgTable(
  'clients',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    domain: varchar('domain', { length: 255 }).notNull(),
    lookerStudioUrl: text('looker_studio_url'),
    brandRegex: text('brand_regex'),
    conversionEvents: jsonb('conversion_events').$type<string[]>().default([]),
    planTier: clientPlanTierEnum('plan_tier').default('standard').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [index('clients_agency_id_idx').on(table.agencyId)],
);

export const dataSources = pgTable(
  'data_sources',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    type: dataSourceTypeEnum('type').notNull(),
    encryptedTokens: text('encrypted_tokens'),
    propertyId: varchar('property_id', { length: 255 }),
    siteUrl: varchar('site_url', { length: 512 }),
    status: dataSourceStatusEnum('status').default('pending').notNull(),
    lastPullAt: timestamp('last_pull_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('data_sources_client_id_idx').on(table.clientId),
    index('data_sources_agency_id_idx').on(table.agencyId),
  ],
);

export const dataPulls = pgTable(
  'data_pulls',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    dataSourceId: uuid('data_source_id')
      .references(() => dataSources.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    rowCount: integer('row_count'),
    error: text('error'),
  },
  (table) => [index('data_pulls_agency_id_idx').on(table.agencyId)],
);

export const dataSnapshots = pgTable(
  'data_snapshots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    date: timestamp('date', { withTimezone: true }).notNull(),
    source: dataSourceTypeEnum('source').notNull(),
    metrics: jsonb('metrics').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('data_snapshots_client_date_idx').on(table.clientId, table.date),
    index('data_snapshots_agency_id_idx').on(table.agencyId),
  ],
);

export const insights = pgTable(
  'insights',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    status: insightStatusEnum('status').default('new').notNull(),
    severity: insightSeverityEnum('severity').default('medium').notNull(),
    impact: integer('impact'),
    effort: integer('effort'),
    title: varchar('title', { length: 500 }).notNull(),
    description: text('description'),
    evidence: jsonb('evidence'),
    sourceAnalyzer: varchar('source_analyzer', { length: 100 }),
    assignedTo: uuid('assigned_to').references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('insights_client_id_idx').on(table.clientId),
    index('insights_agency_id_idx').on(table.agencyId),
  ],
);

export const aiReferrerHits = pgTable(
  'ai_referrer_hits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    date: timestamp('date', { withTimezone: true }).notNull(),
    referrerHost: varchar('referrer_host', { length: 255 }).notNull(),
    landingPage: text('landing_page'),
    sessions: integer('sessions').default(0),
    users: integer('users').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_referrer_hits_client_id_idx').on(table.clientId),
    index('ai_referrer_hits_agency_id_idx').on(table.agencyId),
  ],
);

export const aiBotHits = pgTable(
  'ai_bot_hits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull(),
    botName: varchar('bot_name', { length: 100 }).notNull(),
    botType: varchar('bot_type', { length: 20 }).notNull(),
    path: text('path'),
    statusCode: integer('status_code'),
    verified: boolean('verified'),
    source: varchar('source', { length: 50 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_bot_hits_client_id_idx').on(table.clientId),
    index('ai_bot_hits_agency_id_idx').on(table.agencyId),
  ],
);

export const geoScores = pgTable(
  'geo_scores',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    url: text('url').notNull(),
    score: real('score'),
    subscores: jsonb('subscores'),
    checkedAt: timestamp('checked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('geo_scores_agency_id_idx').on(table.agencyId)],
);

export const aiSimulations = pgTable(
  'ai_simulations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    query: text('query').notNull(),
    engine: varchar('engine', { length: 50 }).notNull(),
    response: text('response'),
    citedDomains: jsonb('cited_domains').$type<string[]>(),
    brandCited: boolean('brand_cited'),
    citationPassage: text('citation_passage'),
    sentiment: varchar('sentiment', { length: 50 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_simulations_client_id_idx').on(table.clientId),
    index('ai_simulations_agency_id_idx').on(table.agencyId),
  ],
);

export const algoUpdates = pgTable('algo_updates', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: timestamp('date', { withTimezone: true }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  type: algoUpdateTypeEnum('type').notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const digests = pgTable(
  'digests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clientId: uuid('client_id')
      .references(() => clients.id)
      .notNull(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    html: text('html'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    deliveryStatus: varchar('delivery_status', { length: 50 }),
    openCount: integer('open_count').default(0),
    clickCount: integer('click_count').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('digests_agency_id_idx').on(table.agencyId)],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agencyId: uuid('agency_id').references(() => agencies.id),
    provider: varchar('provider', { length: 50 }).notNull(),
    model: varchar('model', { length: 100 }).notNull(),
    feature: varchar('feature', { length: 100 }).notNull(),
    tokensIn: integer('tokens_in').notNull(),
    tokensOut: integer('tokens_out').notNull(),
    costUsd: real('cost_usd').notNull(),
    inputHash: varchar('input_hash', { length: 64 }),
    cached: boolean('cached').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('audit_log_agency_id_idx').on(table.agencyId),
    index('audit_log_created_at_idx').on(table.createdAt),
  ],
);

export const budgetState = pgTable('budget_state', {
  id: uuid('id').primaryKey().defaultRandom(),
  lastNotifiedThreshold: real('last_notified_threshold').default(0).notNull(),
  resetOn: budgetResetEnum('reset_on').default('never').notNull(),
  lastResetAt: timestamp('last_reset_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const superAdminLog = pgTable(
  'super_admin_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    superAdminId: uuid('super_admin_id')
      .references(() => superAdmins.id)
      .notNull(),
    action: varchar('action', { length: 100 }).notNull(),
    targetAgencyId: uuid('target_agency_id').references(() => agencies.id),
    payload: jsonb('payload'),
    ipAddress: varchar('ip_address', { length: 45 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('super_admin_log_created_at_idx').on(table.createdAt)],
);

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    agencyId: uuid('agency_id')
      .references(() => agencies.id)
      .notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    role: userRoleEnum('role').default('strategist').notNull(),
    invitedBy: uuid('invited_by')
      .references(() => users.id)
      .notNull(),
    token: varchar('token', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('invitations_agency_id_idx').on(table.agencyId)],
);
