import { getCurrentUser } from "@/src/lib/auth/authorization";
import { ticketRevision } from "@/src/server/ticket-revision";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store, max-age=0" };
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  return Response.json({ revision: await ticketRevision(user) }, { headers });
}
