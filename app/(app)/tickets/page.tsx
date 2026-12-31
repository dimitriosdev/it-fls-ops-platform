import { redirect } from "next/navigation";
import { UserRole } from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import {
  countNewTickets,
  isStaff,
  listTickets,
  lookups,
  modeCounts,
  parseTicketFilters,
  type TicketSearchParams,
} from "@/src/server/queries";
import { ticketRevision } from "@/src/server/ticket-revision";
import TicketListView from "../_components/TicketListView";
import TicketLiveUpdates from "../_components/TicketLiveUpdates";

export const dynamic = "force-dynamic";

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<TicketSearchParams>;
}) {
  const user = await requireUser();
  if (user.role === UserRole.REPORTER) redirect("/dashboard");

  const revision = await ticketRevision(user);
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const staff = isStaff(user.role);
  const filters = parseTicketFilters(await searchParams, {
    staff,
    includeWorkplaceAndCategory: true,
  });
  const [{ items, total }, counts, ticketLookups, newCount] = await Promise.all([
    listTickets(user, filters),
    modeCounts(user, filters.assignee),
    lookups(),
    countNewTickets(),
  ]);

  return (
    <TicketLiveUpdates revision={revision} staff={staff} lang={lang} newCount={newCount}>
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
    </TicketLiveUpdates>
  );
}
