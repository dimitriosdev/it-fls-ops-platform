import { UserRole } from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import {
  countNewTickets,
  listTickets,
  modeCounts,
  parseTicketFilters,
  type TicketSearchParams,
} from "@/src/server/queries";
import { ticketRevision } from "@/src/server/ticket-revision";
import TicketListView from "../_components/TicketListView";
import TicketLiveUpdates from "../_components/TicketLiveUpdates";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<TicketSearchParams>;
}) {
  const user = await requireUser();
  const revision = await ticketRevision(user);
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const isReporter = user.role === UserRole.REPORTER;
  const filters = parseTicketFilters(await searchParams, {
    staff: !isReporter,
    titleOnly: !isReporter,
  });
  const [{ items, total }, counts, newCount] = await Promise.all([
    listTickets(user, filters),
    modeCounts(user),
    isReporter ? Promise.resolve(undefined) : countNewTickets(),
  ]);

  return (
    <TicketLiveUpdates
      revision={revision}
      staff={!isReporter}
      lang={lang}
      newCount={newCount}
    >
      <TicketListView
        rootPath="/dashboard"
        className={isReporter ? "reporter-dashboard" : "support-dashboard"}
        lang={lang}
        filters={filters}
        items={items}
        total={total}
        counts={counts}
        compactTabs={!isReporter}
        title={
          isReporter
            ? t("Mein Dashboard", "My Dashboard")
            : t("Support-Dashboard", "Support Dashboard")
        }
        sub={
          isReporter
            ? t("Deine gemeldeten Ereignisse.", "Your reported tickets.")
            : t(
                "Offene und bearbeitete Ereignisse für Support.",
                "Open and handled tickets for Support.",
              )
        }
      />
    </TicketLiveUpdates>
  );
}
