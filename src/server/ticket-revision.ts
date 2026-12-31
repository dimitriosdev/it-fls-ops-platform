import "server-only";

import { createHash } from "node:crypto";
import { UserRole } from "@/src/generated/prisma/enums";
import { prisma } from "@/src/lib/prisma";
import type { SessionUser } from "./ticket-list";

export async function ticketRevision(user: SessionUser): Promise<string> {
  const scope = user.role === UserRole.REPORTER ? `reporter:${user.id}` : "staff";
  const revision = await prisma.ticketRevision.findUnique({
    where: { scope },
    select: { token: true },
  });
  return createHash("sha256")
    .update(JSON.stringify([scope, revision?.token ?? "0"]))
    .digest("hex");
}
