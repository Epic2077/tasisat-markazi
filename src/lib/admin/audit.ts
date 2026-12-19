import "server-only";
import { headers } from "next/headers";
import { getDb } from "@/src/db/client";
import { activityLogs } from "@/src/db/schema";
import type { StaffUser } from "./auth";

export async function logActivity(input: {
  staff: Pick<StaffUser, "id" | "fullName">;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}): Promise<void> {
  let ip: string | null = null;
  let userAgent: string | null = null;
  try {
    const requestHeaders = await headers();
    ip =
      requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      requestHeaders.get("x-real-ip") ??
      null;
    userAgent = requestHeaders.get("user-agent");
  } catch {
    // No request context (e.g. script); keep null metadata.
  }

  await getDb().insert(activityLogs).values({
    actorId: input.staff.id,
    actorName: input.staff.fullName,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    summary: input.summary ?? null,
    before: input.before ?? null,
    after: input.after ?? null,
    ip,
    userAgent,
  });
}
