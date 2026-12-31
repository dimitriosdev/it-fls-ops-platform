import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/src/lib/i18n";
import {
  LIST_MODES,
  PAGE_SIZE,
  type ListMode,
  type TicketFilters,
  type TicketListItem,
} from "@/src/server/queries";
import AutoFilterForm from "./AutoFilterForm";
import PageHead from "./PageHead";
import TicketTable from "./TicketTable";

type TicketLookups = {
  workplaces: { name: string }[];
  categories: { name: string }[];
  supporters: { id: string; name: string }[];
};

export default function TicketListView({
  title,
  sub,
  rootPath,
  className,
  lang,
  filters,
  items,
  total,
  counts,
  lookups,
  compactTabs = false,
}: {
  title: ReactNode;
  sub: ReactNode;
  rootPath: "/dashboard" | "/tickets";
  className?: string;
  lang: Lang;
  filters: TicketFilters;
  items: TicketListItem[];
  total: number;
  counts: Record<ListMode, number>;
  lookups?: TicketLookups;
  compactTabs?: boolean;
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (over: Record<string, string | undefined>) => {
    const values: Record<string, string | undefined> = {
      mode: filters.mode === "all" ? undefined : filters.mode,
      q: filters.q,
      workplace: filters.workplace,
      category: filters.category,
      assignee: filters.assignee,
      sort: filters.sort === "createdAt" ? undefined : filters.sort,
      dir: filters.dir === "desc" ? undefined : filters.dir,
      ...over,
    };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return `${rootPath}${query ? `?${query}` : ""}`;
  };

  const tabLabels: Record<ListMode, { full: string; compact: string }> = {
    all: {
      full: t("Alle Ereignisse", "All tickets"),
      compact: t("Alle", "All"),
    },
    open: { full: t("Offen", "Open"), compact: t("Offen", "Open") },
    resolved: {
      full: t("Gelöst", "Resolved"),
      compact: t("Gelöst", "Resolved"),
    },
    closed: {
      full: t("Geschlossen", "Closed"),
      compact: t("Geschl.", "Closed"),
    },
  };

  return (
    <main className={className ? `content ${className}` : "content"}>
      <PageHead title={title} sub={sub} />
      <div className="pilltabs incident-view-tabs">
        {LIST_MODES.map((mode) => (
          <Link
            key={mode}
            href={href({ mode: mode === "all" ? undefined : mode, page: undefined })}
            className={filters.mode === mode ? "active" : ""}
          >
            {compactTabs ? (
              <>
                <span className="incident-tab-label-full">{tabLabels[mode].full}</span>
                <span className="incident-tab-label-compact">
                  {tabLabels[mode].compact}
                </span>
              </>
            ) : (
              tabLabels[mode].full
            )}
            <span className={compactTabs ? "incident-tab-count" : undefined}>
              {" "}
              ({counts[mode]})
            </span>
          </Link>
        ))}
      </div>
      <AutoFilterForm className={lookups ? "filters" : "filters reporter-ticket-filters"}>
        <input type="hidden" name="mode" value={filters.mode} />
        <input
          type="search"
          name="q"
          defaultValue={filters.q}
          placeholder={t("Suchen …", "Search …")}
          aria-label={t("Ereignisse suchen", "Search tickets")}
        />
        {lookups && (
          <>
            <select name="workplace" defaultValue={filters.workplace ?? ""}>
              <option value="">{t("Alle Arbeitsplätze", "All workplaces")}</option>
              {lookups.workplaces.map((workplace) => (
                <option key={workplace.name}>{workplace.name}</option>
              ))}
            </select>
            <select name="category" defaultValue={filters.category ?? ""}>
              <option value=""> {t("Alles", "All devices")}</option>
              {lookups.categories.map((category) => (
                <option key={category.name}>{category.name}</option>
              ))}
            </select>
            {lookups.supporters.length > 0 && (
              <select name="assignee" defaultValue={filters.assignee ?? ""}>
                <option value="">{t("Alle Zuständigen", "All assignees")}</option>
                <option value="none">{t("Nicht zugewiesen", "Unassigned")}</option>
                {lookups.supporters.map((supporter) => (
                  <option key={supporter.id} value={supporter.id}>
                    {supporter.name}
                  </option>
                ))}
              </select>
            )}
          </>
        )}
      </AutoFilterForm>
      <TicketTable
        rows={items}
        lang={lang}
        sort={{
          key: filters.sort,
          dir: filters.dir,
          hrefFor: (key) =>
            href({
              sort: key,
              dir: filters.sort === key && filters.dir === "asc" ? "desc" : "asc",
              page: undefined,
            }),
        }}
      />
      <p className="sub" style={{ marginTop: 12 }}>
        {total} {t("Ereignisse", "Tickets")} · {t("Seite", "Page")} {filters.page}/{pages}
      </p>
      {pages > 1 && (
        <div className="formactions" style={{ justifyContent: "flex-start" }}>
          {filters.page > 1 && (
            <Link className="btn" href={href({ page: String(filters.page - 1) })}>
              ← {t("Zurück", "Previous")}
            </Link>
          )}
          {filters.page < pages && (
            <Link className="btn" href={href({ page: String(filters.page + 1) })}>
              {t("Weiter", "Next")} →
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
