"use client";

import type { ReactNode } from "react";
import type { TicketImpact } from "@/src/generated/prisma/enums";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import { ImpactBadge } from "../../_components/TicketStatus";
import EditableSummaryRow from "./EditableSummaryRow";

export default function TicketDescription({
  ticketNumber,
  description,
  workplace,
  category,
  impact,
  categories,
  workplaceHierarchy,
  lang,
  editable,
  resolution,
  children,
}: {
  ticketNumber: number;
  description: string;
  workplace: string;
  category: string;
  impact: TicketImpact | null;
  categories: string[];
  workplaceHierarchy: WorkplaceHierarchy;
  lang: "de" | "en";
  editable: boolean;
  resolution?: string | null;
  children: ReactNode;
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const common = {
    ticketNumber,
    editable,
    lang,
    devices: categories,
    hierarchy: workplaceHierarchy,
    device: category,
  };

  return (
    <>
      <div className="ticket-description-heading">
        <h2>{t("Ticketübersicht", "Ticket summary")}</h2>
      </div>
      <div className="ticket-summary">
        <dl className="ticket-summary-details">
          <EditableSummaryRow
            {...common}
            field="workplace"
            label={t("Wo", "Where")}
            value={workplace}
          />
          <EditableSummaryRow
            {...common}
            field="category"
            label={t("Was / Gerät", "What / Device")}
            value={category}
          />
          <EditableSummaryRow
            {...common}
            field="description"
            label={t("Beschreibung", "Description")}
            value={description}
          />
          <EditableSummaryRow
            {...common}
            field="impact"
            label={t("Auswirkung", "Work impact")}
            value={impact ?? ""}
            display={<ImpactBadge impact={impact} lang={lang} />}
          />
          {resolution && (
            <div className="ticket-summary-row">
              <dt>{t("Lösung", "Resolution")}</dt>
              <dd>{resolution}</dd>
            </div>
          )}
        </dl>
        {children}
      </div>
    </>
  );
}
