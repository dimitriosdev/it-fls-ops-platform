import Link from "next/link";
import { UserRole } from "@/src/generated/prisma/enums";
import { requireUser } from "@/src/lib/auth/authorization";
import { getLang, pick } from "@/src/lib/i18n";
import {
  LIST_MODES,
  listTickets,
  modeCounts,
  PAGE_SIZE,
  type ListMode,
  type TicketFilters,
} from "@/src/server/queries";
import { PageHead, TicketTable } from "../_components/ui";
import AutoFilterForm from "../_components/AutoFilterForm";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) || undefined;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const user = await requireUser();
  const lang = await getLang();
  const t = (de: string, en: string) => pick(lang, de, en);

  if (user.role === UserRole.REPORTER) {
    const sp = await searchParams;
    const mode: ListMode = LIST_MODES.find((m) => m === one(sp.mode)) ?? "all";
    const sortParam = one(sp.sort);
    const filters: TicketFilters = {
      mode,
      q: one(sp.q)?.slice(0, 100),
      sort:
        sortParam === "ticketNumber" || sortParam === "status" ? sortParam : "createdAt",
      dir: one(sp.dir) === "asc" ? "asc" : "desc",
      page: Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1),
    };
    const [{ items, total }, counts] = await Promise.all([
      listTickets(user, filters),
      modeCounts(user),
    ]);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const query = (over: Record<string, string | undefined>) => {
      const base: Record<string, string | undefined> = {
        mode: filters.mode === "all" ? undefined : filters.mode,
        q: filters.q,
        sort: filters.sort === "createdAt" ? undefined : filters.sort,
        dir: filters.dir === "desc" ? undefined : filters.dir,
        ...over,
      };
      const p = new URLSearchParams();
      for (const [key, value] of Object.entries(base)) {
        if (value) p.set(key, value);
      }
      const queryString = p.toString();
      return `/dashboard${queryString ? `?${queryString}` : ""}`;
    };
    const tabLabels: Record<ListMode, string> = {
      all: t("Alle Ereignisse", "All tickets"),
      open: t("Offen", "Open"),
      resolved: t("Gelöst", "Resolved"),
      closed: t("Geschlossen", "Closed"),
    };
    return (
      <main className="content reporter-dashboard">
        <PageHead
          title={t("Mein Dashboard", "My Dashboard")}
          sub={t("Deine gemeldeten Ereignisse.", "Your reported tickets.")}
        />
        <div className="pilltabs incident-view-tabs">
          {LIST_MODES.map((m) => (
            <Link
              key={m}
              href={query({ mode: m === "all" ? undefined : m, page: undefined })}
              className={filters.mode === m ? "active" : ""}
            >
              {tabLabels[m]} <span>({counts[m]})</span>
            </Link>
          ))}
        </div>
        <AutoFilterForm className="filters reporter-ticket-filters">
          <input type="hidden" name="mode" value={filters.mode} />
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder={t("Suchen …", "Search …")}
            aria-label={t("Ereignisse suchen", "Search tickets")}
          />
        </AutoFilterForm>
        <TicketTable
          rows={items}
          lang={lang}
          sort={{
            key: filters.sort,
            dir: filters.dir,
            hrefFor: (key) =>
              query({
                sort: key,
                dir: filters.sort === key && filters.dir === "asc" ? "desc" : "asc",
                page: undefined,
              }),
          }}
        />
        <p className="sub" style={{ marginTop: 12 }}>
          {total} {t("Ereignisse", "tickets")} · {t("Seite", "Page")} {filters.page}/
          {pages}
        </p>
        {pages > 1 && (
          <div className="formactions" style={{ justifyContent: "flex-start" }}>
            {filters.page > 1 && (
              <Link className="btn" href={query({ page: String(filters.page - 1) })}>
                ← {t("Zurück", "Previous")}
              </Link>
            )}
            {filters.page < pages && (
              <Link className="btn" href={query({ page: String(filters.page + 1) })}>
                {t("Weiter", "Next")} →
              </Link>
            )}
          </div>
        )}
      </main>
    );
  } else {
    const sp = await searchParams;
    const mode: ListMode = LIST_MODES.find((m) => m === one(sp.mode)) ?? "all";
    const sortParam = one(sp.sort);
    const filters: TicketFilters = {
      mode,
      q: one(sp.q)?.slice(0, 100),
      titleOnly: true,
      sort:
        sortParam === "ticketNumber" || sortParam === "status" ? sortParam : "createdAt",
      dir: one(sp.dir) === "asc" ? "asc" : "desc",
      page: Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1),
    };
    const [{ items, total }, counts] = await Promise.all([
      listTickets(user, filters),
      modeCounts(user),
    ]);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const query = (over: Record<string, string | undefined>) => {
      const base: Record<string, string | undefined> = {
        mode: filters.mode === "all" ? undefined : filters.mode,
        q: filters.q,
        sort: filters.sort === "createdAt" ? undefined : filters.sort,
        dir: filters.dir === "desc" ? undefined : filters.dir,
        ...over,
      };
      const p = new URLSearchParams();
      for (const [key, value] of Object.entries(base)) {
        if (value) p.set(key, value);
      }
      const queryString = p.toString();
      return `/dashboard${queryString ? `?${queryString}` : ""}`;
    };
    const tabLabels: Record<ListMode, string> = {
      all: t("Alle Ereignisse", "All tickets"),
      open: t("Offen", "Open"),
      resolved: t("Gelöst", "Resolved"),
      closed: t("Geschlossen", "Closed"),
    };
    const compactTabLabels: Record<ListMode, string> = {
      all: t("Alle", "All"),
      open: t("Offen", "Open"),
      resolved: t("Gelöst", "Resolved"),
      closed: t("Geschl.", "Closed"),
    };

    return (
      <main className="content support-dashboard">
        <PageHead
          title={t("Support-Dashboard", "Support Dashboard")}
          sub={t(
            "Offene und bearbeitete Ereignisse für Support.",
            "Open and handled tickets for Support.",
          )}
        />
        <div className="pilltabs incident-view-tabs">
          {LIST_MODES.map((m) => (
            <Link
              key={m}
              href={query({
                mode: m === "all" ? undefined : m,
                page: undefined,
              })}
              className={filters.mode === m ? "active" : ""}
            >
              <span className="incident-tab-label-full">{tabLabels[m]}</span>
              <span className="incident-tab-label-compact">{compactTabLabels[m]}</span>
              <span className="incident-tab-count">({counts[m]})</span>
            </Link>
          ))}
        </div>
        <AutoFilterForm className="filters">
          <input type="hidden" name="mode" value={filters.mode} />
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder={t("Suchen …", "Search …")}
            aria-label={t("Ereignisse suchen", "Search tickets")}
          />
        </AutoFilterForm>
        <TicketTable
          rows={items}
          lang={lang}
          sort={{
            key: filters.sort,
            dir: filters.dir,
            hrefFor: (key) =>
              query({
                sort: key,
                dir: filters.sort === key && filters.dir === "asc" ? "desc" : "asc",
                page: undefined,
              }),
          }}
        />
        <p className="sub" style={{ marginTop: 12 }}>
          {total} {t("Ereignisse", "tickets")} · {t("Seite", "Page")} {filters.page}/
          {pages}
        </p>
        {pages > 1 && (
          <div className="formactions" style={{ justifyContent: "flex-start" }}>
            {filters.page > 1 && (
              <Link className="btn" href={query({ page: String(filters.page - 1) })}>
                ← {t("Zurück", "Previous")}
              </Link>
            )}
            {filters.page < pages && (
              <Link className="btn" href={query({ page: String(filters.page + 1) })}>
                {t("Weiter", "Next")} →
              </Link>
            )}
          </div>
        )}
      </main>
    );
  }
}
