import "server-only";

import { TicketStatus } from "@/src/generated/prisma/enums";
import { prisma } from "@/src/lib/prisma";
import { ticketListSelect } from "./ticket-list";

const zurichParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Zurich",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export async function statsPayload() {
  const rows = await prisma.ticket.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      createdAt: true,
      status: true,
      timeSpentMinutes: true,
      resolutionType: true,
      workplace: { select: { name: true } },
      category: { select: { name: true } },
      reporter: { select: { name: true } },
      assignedSupporter: { select: { name: true } },
    },
  });

  const tickets = rows.map((row) => {
    const parts = Object.fromEntries(
      zurichParts.formatToParts(row.createdAt).map((part) => [part.type, part.value]),
    );
    const device =
      row.resolutionType &&
      !["ACTION_TAKEN", "EXTERNAL", "SELF_RESOLVED", "REPORTER"].includes(
        row.resolutionType,
      )
        ? [row.resolutionType]
        : [];
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      wd: WEEKDAYS.indexOf(parts.weekday),
      hr: Number(parts.hour),
      cats: [row.category.name],
      names: device,
      dept: null,
      line: null,
      lean: null,
      role: null,
      from: row.reporter.name,
      sup: row.assignedSupporter?.name ?? null,
      resolved:
        row.status === TicketStatus.RESOLVED || row.status === TicketStatus.CLOSED,
      min: row.timeSpentMinutes ?? 0,
      estCat: null,
      estimated: false,
      loc: row.workplace.name,
      match: null,
    };
  });

  const supporters = [
    ...new Set(
      tickets.map((ticket) => ticket.sup).filter((name): name is string => !!name),
    ),
  ].sort();
  return { generatedAt: new Date().toISOString(), supporters, tickets };
}

export async function reporterTicketReports(reporterId: string) {
  const where = { reporterId };
  const [total, categories, workplaces] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.groupBy({
      by: ["categoryId"],
      where,
      _count: { _all: true },
      orderBy: { _count: { categoryId: "desc" } },
      take: 5,
    }),
    prisma.ticket.groupBy({
      by: ["workplaceId"],
      where,
      _count: { _all: true },
      orderBy: { _count: { workplaceId: "desc" } },
      take: 5,
    }),
  ]);
  const [categoryNames, workplaceNames] = await Promise.all([
    prisma.category.findMany({
      where: { id: { in: categories.map((item) => item.categoryId) } },
      select: { id: true, name: true },
    }),
    prisma.workplace.findMany({
      where: { id: { in: workplaces.map((item) => item.workplaceId) } },
      select: { id: true, name: true },
    }),
  ]);
  const categoryNameById = new Map(categoryNames.map((item) => [item.id, item.name]));
  const workplaceNameById = new Map(workplaceNames.map((item) => [item.id, item.name]));

  return {
    total,
    topCategories: categories.map((item) => ({
      label: categoryNameById.get(item.categoryId) ?? "–",
      value: item._count._all,
    })),
    topWorkplaces: workplaces.map((item) => ({
      label: workplaceNameById.get(item.workplaceId) ?? "–",
      value: item._count._all,
    })),
  };
}

function startOfDay(date: Date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

export async function staffDashboard() {
  const today = startOfDay(new Date());
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const [newTickets, open, unassigned, resolvedToday, resolvedWeek] = await Promise.all([
    prisma.ticket.findMany({
      where: { status: TicketStatus.NEW },
      select: ticketListSelect,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.ticket.count({
      where: { status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] } },
    }),
    prisma.ticket.count({
      where: {
        assignedSupporterId: null,
        status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] },
      },
    }),
    prisma.ticket.count({
      where: { resolvedAt: { gte: today }, resolutionType: { not: "REPORTER" } },
    }),
    prisma.ticket.count({
      where: { resolvedAt: { gte: weekStart }, resolutionType: { not: "REPORTER" } },
    }),
  ]);
  return { newTickets, open, unassigned, resolvedToday, resolvedWeek };
}

export async function adminOverview() {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [workplaces, categories, perSupporter, recent] = await Promise.all([
    prisma.ticket.groupBy({
      by: ["workplaceId"],
      _count: { _all: true },
      orderBy: { _count: { workplaceId: "desc" } },
      take: 8,
    }),
    prisma.ticket.groupBy({
      by: ["categoryId"],
      _count: { _all: true },
      orderBy: { _count: { categoryId: "desc" } },
      take: 10,
    }),
    prisma.ticket.groupBy({
      by: ["assignedSupporterId"],
      where: { status: { in: [TicketStatus.NEW, TicketStatus.IN_PROGRESS] } },
      _count: { _all: true },
    }),
    prisma.ticket.findMany({
      where: { createdAt: { gte: since } },
      select: ticketListSelect,
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);
  const [workplaceNames, categoryNames, users] = await Promise.all([
    prisma.workplace.findMany({
      where: { id: { in: workplaces.map((item) => item.workplaceId) } },
      select: { id: true, name: true },
    }),
    prisma.category.findMany({
      where: { id: { in: categories.map((item) => item.categoryId) } },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: {
        id: {
          in: perSupporter.flatMap((item) =>
            item.assignedSupporterId ? [item.assignedSupporterId] : [],
          ),
        },
      },
      select: { id: true, name: true },
    }),
  ]);
  const nameFor = (
    rows: { id: string; name: string }[],
    id: string | null,
    fallback: string,
  ) => rows.find((row) => row.id === id)?.name ?? fallback;

  return {
    topWorkplaces: workplaces.map((item) => ({
      label: nameFor(workplaceNames, item.workplaceId, "?"),
      value: item._count._all,
    })),
    topCategories: categories.map((item) => ({
      label: nameFor(categoryNames, item.categoryId, "?"),
      value: item._count._all,
    })),
    openBySupporter: perSupporter
      .map((item) => ({
        label: nameFor(users, item.assignedSupporterId, ""),
        value: item._count._all,
        unassigned: !item.assignedSupporterId,
      }))
      .sort((a, b) => b.value - a.value),
    recent,
  };
}
