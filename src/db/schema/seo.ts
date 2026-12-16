import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const seoEntityType = pgEnum("seo_entity_type", [
  "product",
  "category",
  "brand",
  "page",
  "post",
]);

// One polymorphic metadata row per public entity. The unique index on
// (entity_type, entity_id) guarantees a single metadata source per page.
export const seoMeta = pgTable(
  "seo_meta",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: seoEntityType("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    title: text("title"),
    description: text("description"),
    canonical: text("canonical"),
    robots: text("robots").notNull().default("index, follow"),
    ogTitle: text("og_title"),
    ogDescription: text("og_description"),
    ogImageId: uuid("og_image_id"),
    twitterTitle: text("twitter_title"),
    twitterDescription: text("twitter_description"),
    schemaOverride: text("schema_override"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("seo_meta_entity_unique_idx").on(t.entityType, t.entityId)],
);

export const redirectStatus = pgEnum("redirect_status", ["301", "302", "410"]);

export const redirects = pgTable("redirects", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromPath: text("from_path").notNull().unique(),
  toPath: text("to_path"),
  status: redirectStatus("status").notNull().default("301"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
