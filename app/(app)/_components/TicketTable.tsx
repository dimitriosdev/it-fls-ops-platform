import Link from "next/link";
import type { Lang } from "@/src/lib/i18n";
import type { TicketListItem } from "@/src/server/queries";
import { Badge, formatDate, ticketRef } from "./TicketStatus";

export interface SortSpec {
  key: string;
  dir: "asc" | "desc";
  hrefFor: (key: string) => string;
}

export default function TicketTable({
  rows,
  lang,
  sort,
}: {
  rows: TicketListItem[];
  lang: Lang;
  sort?: SortSpec;
}) {
  const en = lang === "en";
  if (rows.length === 0) {
    return (
      <div className="empty">
        {en ? "No tickets found." : "Keine Ereignisse gefunden."}
      </div>
    );
  }

  return (
    <>
      {sort && (
        <nav
          className="ticket-card-sort"
          aria-label={en ? "Sort tickets" : "Ereignisse sortieren"}
        >
          <span>{en ? "Sort by:" : "Sortieren nach:"}</span>
          {(
            [
              ["createdAt", en ? "Created" : "Erstellt"],
              ["ticketNumber", "ID"],
              ["status", "Status"],
            ] as const
          ).map(([key, label]) => {
            const active = sort.key === key;
            return (
              <Link
                key={key}
                href={sort.hrefFor(key)}
                className={active ? "active" : ""}
                aria-current={active ? "true" : undefined}
              >
                {label}
                {active ? (sort.dir === "asc" ? " ▲" : " ▼") : ""}
              </Link>
            );
          })}
        </nav>
      )}
      <div className="ticket-cards">
        {rows.map((ticket) => (
          <Link
            className={`ticket-card status-${ticket.status.toLowerCase()} impact-card-${ticket.impact?.toLowerCase() ?? "unspecified"}`}
            href={`/tickets/${ticket.ticketNumber}`}
            key={ticket.id}
          >
            <div className="ticket-card-meta">
              <strong>{ticketRef(ticket.ticketNumber)}</strong>
              <span>{formatDate(ticket.createdAt)}</span>
            </div>
            <div className="ticket-card-heading">
              <Badge status={ticket.status} lang={lang} />
            </div>
            <h2 className="ticket-card-title">
              {ticket.category.name} — {ticket.description}
            </h2>
            <dl className="ticket-card-facts">
              <div>
                <dt>{en ? "Workplace" : "Arbeitsplatz"}</dt>
                <dd>{ticket.workplace.name}</dd>
              </div>
              <div className="ticket-card-assignee">
                <dt>{en ? "Assigned to" : "Zugewiesen an"}</dt>
                <dd>
                  {ticket.assignedSupporter?.name ??
                    (en ? "Unassigned" : "Nicht zugewiesen")}
                </dd>
              </div>
            </dl>
          </Link>
        ))}
      </div>
    </>
  );
}
