import { pgSchema, jsonb, integer, text, timestamp, uuid, primaryKey, unique } from 'drizzle-orm/pg-core';
const platform = pgSchema('platform');
export const outbox = platform.table('outbox', {
  organizationId: uuid('organization_id').notNull(), id: uuid('id').defaultRandom().notNull(), aggregateId: uuid('aggregate_id').notNull(),
  eventId: uuid('event_id').notNull(), eventType: text('event_type').notNull(), payload: jsonb('payload').notNull(),
  occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(), attempts: integer('attempts').notNull().default(0),
  availableAt: timestamp('available_at', { withTimezone: true }).notNull().defaultNow(),
  claimedAt: timestamp('claimed_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }), deadLetteredAt: timestamp('dead_lettered_at', { withTimezone: true }),
}, (table) => [primaryKey({ columns: [table.organizationId, table.id] }), unique().on(table.organizationId, table.eventId)]);
export const inbox = platform.table('inbox', {
  organizationId: uuid('organization_id').notNull(), handler: text('handler').notNull(), eventId: uuid('event_id').notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }).notNull(),
}, (table) => [primaryKey({ columns: [table.organizationId, table.handler, table.eventId] })]);
export const jobs = platform.table('jobs', {
  organizationId: uuid('organization_id').notNull(), id: uuid('id').defaultRandom().notNull(), name: text('name').notNull(), payload: jsonb('payload').notNull(),
  availableAt: timestamp('available_at', { withTimezone: true }).notNull(), attempts: integer('attempts').notNull().default(0),
  claimedAt: timestamp('claimed_at', { withTimezone: true }), completedAt: timestamp('completed_at', { withTimezone: true }),
  deadLetteredAt: timestamp('dead_lettered_at', { withTimezone: true }),
}, (table) => [primaryKey({ columns: [table.organizationId, table.id] })]);
export const deliveries = platform.table('deliveries', {
  organizationId: uuid('organization_id').notNull(), id: uuid('id').defaultRandom().notNull(), eventId: uuid('event_id').notNull(), target: text('target').notNull(),
  payload: jsonb('payload').notNull(), availableAt: timestamp('available_at', { withTimezone: true }).notNull(), attempts: integer('attempts').notNull().default(0),
  claimedAt: timestamp('claimed_at', { withTimezone: true }), completedAt: timestamp('completed_at', { withTimezone: true }),
  deadLetteredAt: timestamp('dead_lettered_at', { withTimezone: true }),
}, (table) => [primaryKey({ columns: [table.organizationId, table.id] })]);
