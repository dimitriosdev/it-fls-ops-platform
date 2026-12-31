import { UserRole } from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import {
  listTickets,
  modeCounts,
  parseTicketFilters,
  type TicketSearchParams,
} from "@/src/server/queries";
import TicketListView from "../_components/TicketListView";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<TicketSearchParams>;
}) {
  const user = await requireUser();
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);
  const isReporter = user.role === UserRole.REPORTER;
  const filters = parseTicketFilters(await searchParams, {
    staff: !isReporter,
    titleOnly: !isReporter,
  });
  const [{ items, total }, counts] = await Promise.all([
    listTickets(user, filters),
    modeCounts(user),
  ]);

  return (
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
  );
}
