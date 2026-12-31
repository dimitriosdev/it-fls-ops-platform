import "server-only";

import type { Prisma } from "@/src/generated/prisma/client";
import { TicketStatus, UserRole } from "@/src/generated/prisma/enums";
import { prisma } from "@/src/lib/prisma";

export type SessionUser = { id: string; role: UserRole };
export const PAGE_SIZE = 50;
export const LIST_MODES = ["all", "open", "resolved", "closed"] as const;
export type ListMode = (typeof LIST_MODES)[number];

const MODE_STATUS: Record<ListMode, TicketStatus[] | undefined> = {
  all: undefined,
  open: [TicketStatus.NEW, TicketStatus.IN_PROGRESS],
  resolved: [TicketStatus.RESOLVED],
  closed: [TicketStatus.CLOSED],
};

export const isStaff = (role: UserRole) =>
  role === UserRole.ADMIN || role === UserRole.SUPPORTER;

const scope = (user: SessionUser): Prisma.TicketWhereInput =>
  isStaff(user.role) ? {} : { reporterId: user.id };

export const ticketListSelect = {
  id: true,
  ticketNumber: true,
  description: true,
  impact: true,
  status: true,
  createdAt: true,
  workplace: { select: { name: true } },
  category: { select: { name: true } },
  reporter: { select: { name: true } },
  assignedSupporter: { select: { id: true, name: true } },
} satisfies Prisma.TicketSelect;

export type TicketListItem = Prisma.TicketGetPayload<{ select: typeof ticketListSelect }>;

export interface TicketFilters {
  mode: ListMode;
  q?: string;
  titleOnly?: boolean;
  status?: TicketStatus;
  workplace?: string;
  category?: string;
  assignee?: string;
  sort: "createdAt" | "ticketNumber" | "status";
  dir: "asc" | "desc";
  page: number;
}

export type TicketSearchParams = Record<string, string | string[] | undefined>;

const firstParam = (params: TicketSearchParams, key: string) => {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value) || undefined;
};

export function parseTicketFilters(
  params: TicketSearchParams,
  options: {
    staff?: boolean;
    titleOnly?: boolean;
    includeWorkplaceAndCategory?: boolean;
  } = {},
): TicketFilters {
  const modeParam = firstParam(params, "mode");
  const sortParam = firstParam(params, "sort");

  return {
    mode: LIST_MODES.find((mode) => mode === modeParam) ?? "all",
    q: firstParam(params, "q")?.slice(0, 100),
    titleOnly: options.titleOnly,
    ...(options.includeWorkplaceAndCategory
      ? {
          workplace: firstParam(params, "workplace"),
          category: firstParam(params, "category"),
        }
      : {}),
    assignee: options.staff ? firstParam(params, "assignee") : undefined,
    sort:
      sortParam === "ticketNumber" || sortParam === "status" ? sortParam : "createdAt",
    dir: firstParam(params, "dir") === "asc" ? "asc" : "desc",
    page: Math.max(1, Number.parseInt(firstParam(params, "page") ?? "1", 10) || 1),
  };
}

function assigneeWhere(assignee?: string): Prisma.TicketWhereInput {
  if (!assignee) return {};
  return assignee === "none"
    ? { assignedSupporterId: null }
    : { assignedSupporterId: assignee };
}

function buildWhere(
  user: SessionUser,
  filters: Omit<TicketFilters, "sort" | "dir" | "page">,
) {
  const and: Prisma.TicketWhereInput[] = [scope(user)];
  const statuses = MODE_STATUS[filters.mode];
  if (statuses) and.push({ status: { in: statuses } });
  if (filters.status) and.push({ status: filters.status });
  if (filters.workplace) and.push({ workplace: { name: filters.workplace } });
  if (filters.category) and.push({ category: { name: filters.category } });
  if (filters.assignee === "none") and.push({ assignedSupporterId: null });
  else if (filters.assignee) and.push({ assignedSupporterId: filters.assignee });
  if (filters.q && filters.titleOnly) {
    for (const word of filters.q.split(/[\s—]+/).filter(Boolean)) {
      and.push({
        OR: [
          { category: { name: { contains: word, mode: "insensitive" } } },
          { description: { contains: word, mode: "insensitive" } },
        ],
      });
    }
  } else if (filters.q) {
    const number = Number.parseInt(filters.q.replace(/\D/g, ""), 10);
    and.push({
      OR: [
        { description: { contains: filters.q, mode: "insensitive" } },
        { reporter: { name: { contains: filters.q, mode: "insensitive" } } },
        { assignedSupporter: { name: { contains: filters.q, mode: "insensitive" } } },
        ...(Number.isFinite(number) ? [{ ticketNumber: number }] : []),
      ],
    });
  }
  return { AND: and } satisfies Prisma.TicketWhereInput;
}

export async function listTickets(user: SessionUser, filters: TicketFilters) {
  const where = buildWhere(user, filters);
  const [items, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      select: ticketListSelect,
      orderBy: { [filters.sort]: filters.dir },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.ticket.count({ where }),
  ]);
  return { items, total };
}

export async function modeCounts(user: SessionUser, assignee?: string) {
  const base = {
    AND: [scope(user), assigneeWhere(assignee)],
  } satisfies Prisma.TicketWhereInput;
  const entries = await Promise.all(
    LIST_MODES.map(async (mode) => {
      const statuses = MODE_STATUS[mode];
      const count = await prisma.ticket.count({
        where: statuses ? { AND: [base, { status: { in: statuses } }] } : base,
      });
      return [mode, count] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<ListMode, number>;
}

export async function getTicketByNumber(user: SessionUser, ticketNumber: number) {
  return prisma.ticket.findFirst({
    where: { ticketNumber, ...scope(user) },
    include: {
      workplace: { select: { name: true } },
      category: { select: { name: true } },
      reporter: { select: { id: true, name: true } },
      assignedSupporter: { select: { id: true, name: true } },
      attachments: { orderBy: { uploadedAt: "desc" } },
      history: {
        orderBy: { occurredAt: "desc" },
        include: { actor: { select: { name: true } } },
      },
    },
  });
}

export async function lookups() {
  const [workplaces, categories, supporters] = await Promise.all([
    prisma.workplace.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { name: true },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { name: true },
    }),
    prisma.user.findMany({
      where: { isActive: true, role: { in: [UserRole.ADMIN, UserRole.SUPPORTER] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  return { workplaces, categories, supporters };
}

export async function countNewTickets() {
  return prisma.ticket.count({ where: { status: TicketStatus.NEW } });
}
