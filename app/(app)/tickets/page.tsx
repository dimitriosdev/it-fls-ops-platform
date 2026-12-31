import { redirect } from "next/navigation";
import { UserRole } from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import {
  isStaff,
  listTickets,
  lookups,
  modeCounts,
  parseTicketFilters,
  type TicketSearchParams,
} from "@/src/server/queries";
import TicketListView from "../_components/TicketListView";

export const dynamic = "force-dynamic";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<TicketSearchParams>;
}) {
  const user = await requireUser();
  if (user.role === UserRole.REPORTER) redirect("/dashboard");

  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const staff = isStaff(user.role);
  const filters = parseTicketFilters(await searchParams, {
    staff,
    includeWorkplaceAndCategory: true,
  });
  const [{ items, total }, counts, ticketLookups] = await Promise.all([
    listTickets(user, filters),
    modeCounts(user, filters.assignee),
    lookups(),
  ]);

  return (
    <TicketListView
      rootPath="/tickets"
      lang={lang}
      filters={filters}
      items={items}
      total={total}
      counts={counts}
      lookups={ticketLookups}
      title={t("Ereignisse", "Tickets")}
      sub={t(
        "Alle gemeldeten und bearbeiteten Ereignisse.",
        "All reported and handled tickets.",
      )}
    />
  );
}
