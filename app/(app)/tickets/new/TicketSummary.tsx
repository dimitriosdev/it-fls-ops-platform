import type { WorkplaceSuggestion } from "../TicketSuggestions";
import type { WorkImpact } from "./ProblemField";

export default function TicketSummary({
  workplaceQuery,
  selectedWorkplace,
  deviceQuery,
  selectedDevice,
  exactDevice,
  description,
  impact,
  lang,
}: {
  workplaceQuery: string;
  selectedWorkplace: WorkplaceSuggestion | null;
  deviceQuery: string;
  selectedDevice: string | null;
  exactDevice: string | undefined;
  description: string;
  impact: WorkImpact | null;
  lang: "de" | "en";
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const hasContent = Boolean(
    workplaceQuery.trim() || deviceQuery.trim() || description.trim() || impact,
  );
  const ready =
    Boolean(workplaceQuery.trim()) &&
    Boolean(deviceQuery.trim()) &&
    description.trim().length >= 5 &&
    Boolean(impact);

  return (
    <section
      className={`incident-summary${hasContent ? "" : " is-empty"}`}
      aria-label={t("Ticketübersicht", "Ticket summary")}
    >
      <div className="incident-summary-header">
        <span>{t("Ticketübersicht", "Ticket summary")}</span>
        <small>
          {ready
            ? t("Bereit zum Senden", "Ready to submit")
            : t("Wird ausgefüllt", "In progress")}
        </small>
      </div>
      {hasContent && (
        <dl className="incident-summary-items">
          {workplaceQuery.trim() && (
            <div>
              <dt>{t("Wo", "Where")}</dt>
              <dd>{selectedWorkplace?.path ?? workplaceQuery.trim()}</dd>
            </div>
          )}
          {deviceQuery.trim() && (
            <div>
              <dt>{t("Gerät", "Device")}</dt>
              <dd>{selectedDevice ?? exactDevice ?? deviceQuery.trim()}</dd>
            </div>
          )}
          {description.trim() && (
            <div>
              <dt>{t("Beschreibung", "Description")}</dt>
              <dd>{description.trim()}</dd>
            </div>
          )}
          {impact && (
            <div>
              <dt>{t("Auswirkung", "Impact")}</dt>
              <dd className={`summary-impact summary-impact-${impact.toLowerCase()}`}>
                {impact === "BLOCKED"
                  ? t("Blockiert", "Blocked")
                  : t("Beeinträchtigt", "Slowed down")}
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
