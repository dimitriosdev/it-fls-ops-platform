import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  TicketHistoryAction,
  TicketImpact,
  TicketStatus,
  UserRole,
} from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { prisma } from "@/src/lib/prisma";
import type { TicketResult } from "./tickets";

const id = z.string().min(1);
const ticketIdSchema = z.object({ ticketId: id });
const reporterResolveSchema = z.object({
  ticketId: id,
  resolutionText: z.string().trim().min(5).max(5000),
});
const updateReporterDetailsSchema = z.discriminatedUnion("field", [
  z.object({
    ticketId: id,
    field: z.literal("description"),
    value: z.string().trim().min(5).max(5000),
  }),
  z.object({
    ticketId: id,
    field: z.literal("workplace"),
    value: z.string().trim().min(1).max(200),
  }),
  z.object({
    ticketId: id,
    field: z.literal("category"),
    value: z.string().trim().min(1).max(120),
  }),
  z.object({ ticketId: id, field: z.literal("impact"), value: z.enum(TicketImpact) }),
]);

const fail = (error: string): TicketResult => ({ ok: false, error });
const done = (ticketId: string, ticketNumber?: number): TicketResult => {
  revalidatePath("/dashboard");
  revalidatePath("/tickets");
  revalidatePath("/stats");
  return { ok: true, ticketId, ticketNumber };
};

const isStaff = (role: UserRole) =>
  role === UserRole.ADMIN || role === UserRole.SUPPORTER;

class ReporterTicketUpdateRejected extends Error {}

export async function updateReporterTicketDetails(input: unknown): Promise<TicketResult> {
  const user = await requireUser();
  const parsed = updateReporterDetailsSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid ticket details.");
  if (user.role !== UserRole.REPORTER) {
    return fail("Only reporters can edit ticket details.");
  }
  const { ticketId } = parsed.data;

  try {
    return await prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: {
          id: ticketId,
          reporterId: user.id,
          status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] },
        },
        select: {
          ticketNumber: true,
          category: { select: { id: true, name: true } },
        },
      });
      if (!ticket) throw new ReporterTicketUpdateRejected();

      let data:
        | { workplaceId: string }
        | { categoryId: string }
        | { description: string }
        | { impact: TicketImpact };
      if (parsed.data.field === "workplace") {
        const workplace = await tx.workplace.upsert({
          where: { name: parsed.data.value },
          update: {},
          create: { name: parsed.data.value },
        });
        data = { workplaceId: workplace.id };
      } else if (parsed.data.field === "category") {
        const categoryName = parsed.data.value;
        if (ticket.category.name.toLowerCase() === categoryName.toLowerCase()) {
          data = { categoryId: ticket.category.id };
        } else {
          const activeNames = await tx.category.findMany({
            where: { isActive: true },
            select: { name: true },
          });
          const normalizedName =
            activeNames.find(
              ({ name }) => name.toLowerCase() === categoryName.toLowerCase(),
            )?.name ?? categoryName;
          const category = await tx.category.upsert({
            where: { name: normalizedName },
            update: { isActive: true },
            create: { name: normalizedName, isActive: true },
          });
          data = { categoryId: category.id };
        }
      } else if (parsed.data.field === "description") {
        data = { description: parsed.data.value };
      } else {
        data = { impact: parsed.data.value };
      }

      const { count } = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          reporterId: user.id,
          status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] },
        },
        data,
      });
      if (count === 0) throw new ReporterTicketUpdateRejected();

      const result = done(ticketId, ticket.ticketNumber);
      revalidatePath(`/tickets/${ticket.ticketNumber}`);
      return result;
    });
  } catch (error) {
    if (error instanceof ReporterTicketUpdateRejected) {
      return fail("Only your active tickets can be edited.");
    }
    throw error;
  }
}

export async function reporterResolveTicket(input: unknown): Promise<TicketResult> {
  const user = await requireUser();
  const parsed = reporterResolveSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid input.");
  const { ticketId, resolutionText } = parsed.data;

  return prisma.$transaction(async (tx) => {
    const before = await tx.ticket.findUnique({
      where: { id: ticketId },
      select: { reporterId: true, status: true },
    });
    if (!before) return fail("Ticket not found.");
    if (before.reporterId !== user.id) return fail("Only the reporter can do this.");

    const { count } = await tx.ticket.updateMany({
      where: {
        id: ticketId,
        status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] },
      },
      data: {
        status: TicketStatus.RESOLVED,
        resolvedAt: new Date(),
        resolutionType: "REPORTER",
        resolutionText,
      },
    });
    if (count === 0) return fail("Ticket is already resolved or closed.");

    await tx.ticketHistory.create({
      data: {
        ticketId,
        actorId: user.id,
        action: TicketHistoryAction.RESOLVED,
        fromStatus: before.status,
        toStatus: TicketStatus.RESOLVED,
        details: "Marked as resolved by reporter",
      },
    });
    return done(ticketId);
  });
}

export async function reopenTicket(input: unknown): Promise<TicketResult> {
  const user = await requireUser();
  const parsed = ticketIdSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid input.");
  const { ticketId } = parsed.data;

  return prisma.$transaction(async (tx) => {
    const before = await tx.ticket.findUnique({
      where: { id: ticketId },
      select: { reporterId: true, status: true, assignedSupporterId: true },
    });
    if (!before) return fail("Ticket not found.");
    if (!isStaff(user.role) && before.reporterId !== user.id) {
      return fail("You are not allowed to reopen this ticket.");
    }

    const next = before.assignedSupporterId ? TicketStatus.IN_PROGRESS : TicketStatus.NEW;
    const { count } = await tx.ticket.updateMany({
      where: {
        id: ticketId,
        status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] },
      },
      data: { status: next, resolvedAt: null, closedAt: null },
    });
    if (count === 0) return fail("Only resolved or closed tickets can be reopened.");

    await tx.ticketHistory.create({
      data: {
        ticketId,
        actorId: user.id,
        action: TicketHistoryAction.REOPENED,
        fromStatus: before.status,
        toStatus: next,
      },
    });
    return done(ticketId);
  });
}
