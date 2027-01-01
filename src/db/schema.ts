import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const subscribers = pgTable("subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  source: text("source"),
  confirmed: boolean("confirmed").notNull().default(false),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Subscriber = typeof subscribers.$inferSelect;

export const signals = pgTable("signals", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  excerpt: text("excerpt"),
  heroImage: text("hero_image"),
  blocks: jsonb("blocks").notNull().default([]),
  dateLabel: text("date_label"),
  publishedOn: date("published_on"),
  status: text("status").notNull().default("draft"),
  featured: boolean("featured").notNull().default(false),
  broadcastId: text("broadcast_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull(),
  slug: text("slug"),
  codename: text("codename"),
  subtitle: text("subtitle"),
  summary: text("summary"),
  heroImage: text("hero_image"),
  blocks: jsonb("blocks").notNull().default([]),
  stage: text("stage").notNull().default("in_development"),
  status: text("status").notNull().default("draft"),
  featured: boolean("featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  broadcastId: text("broadcast_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const templates = pgTable("templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  kind: text("kind").notNull(), // 'signal' | 'project' | 'email'
  title: text("title"),
  subtitle: text("subtitle"),
  summary: text("summary"),
  heroImage: text("hero_image"),
  blocks: jsonb("blocks").notNull().default([]),
  emailOptions: jsonb("email_options").default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type SignalRow = typeof signals.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type TemplateRow = typeof templates.$inferSelect;

/** Single public settings row; intentionally contains no delivery or secrets. */
export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  showSignalDates: boolean("show_signal_dates").notNull().default(false),
  seoTitle: text("seo_title").notNull(),
  seoDescription: text("seo_description").notNull(),
  shareImage: text("share_image").notNull(),
  footerTagline: text("footer_tagline").notNull(),
  generalEmail: text("general_email").notNull(),
  supportEmail: text("support_email").notNull(),
  pressEmail: text("press_email").notNull(),
  businessEmail: text("business_email").notNull(),
  instagramUrl: text("instagram_url").notNull().default(""),
  youtubeUrl: text("youtube_url").notNull().default(""),
  // Historical column retained; never read or updated by current public/admin settings.
  xUrl: text("x_url").notNull().default(""),
  threadsUrl: text("threads_url").notNull().default(""),
  linkedinUrl: text("linkedin_url").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Public team card data; no personal contact details or access credentials. */
export const teamMembers = pgTable("team_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  initials: text("initials").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  description: text("description").notNull(),
  design: integer("design").notNull(),
  code: integer("code").notNull(),
  dragon: integer("dragon").notNull(),
  flavor: text("flavor").notNull(),
  seed: integer("seed").notNull(),
  imageUrl: text("image_url"),
  imageAlt: text("image_alt"),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TeamMemberRow = typeof teamMembers.$inferSelect;

/** Server-only Incubator campaign configuration, including unreleased content. */
export const incubatorSettings = pgTable("incubator_settings", {
  id: integer("id").primaryKey().default(1),
  config: jsonb("config").notNull(),
  revision: integer("revision").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
