import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

// First-party search query log. Captures what visitors search for and how many
// results came back, so administrators can spot no-result searches (Phase 5
// surfaces these insights in the analytics dashboard).
export const searchQueries = pgTable("search_queries", {
  id: uuid("id").primaryKey().defaultRandom(),
  query: text("query").notNull(),
  normalizedQuery: text("normalized_query").notNull(),
  resultsCount: integer("results_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
