import "server-only";
import { getDb } from "@/src/db/client";
import { searchQueries } from "@/src/db/schema";

/**
 * Records a search query for analytics (especially no-result searches).
 * Best-effort: a logging failure must never break the search page.
 */
export async function logSearchQuery(
  query: string,
  normalizedQuery: string,
  resultsCount: number,
): Promise<void> {
  try {
    await getDb().insert(searchQueries).values({
      query,
      normalizedQuery,
      resultsCount,
    });
  } catch (error) {
    console.error("Failed to log search query", error);
  }
}
