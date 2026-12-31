import {
  TicketStatus as TicketStatusEnum,
  type TicketImpact,
} from "@/src/generated/prisma/enums";
import type { Lang } from "@/src/lib/i18n";

const STATUS: Record<TicketStatusEnum, { cls: string; de: string; en: string }> = {
  NEW: { cls: "b-new", de: "Neu", en: "New" },
  IN_PROGRESS: { cls: "b-progress", de: "In Bearbeitung", en: "In progress" },
  RESOLVED: { cls: "b-resolved", de: "Gelöst", en: "Resolved" },
  CLOSED: { cls: "b-closed", de: "Geschlossen", en: "Closed" },
};

export const statusLabel = (status: TicketStatusEnum, lang: Lang) => STATUS[status][lang];

export const ticketRef = (ticketNumber: number) => `INC-${ticketNumber}`;

export function formatDate(date: Date | null | undefined): string {
  return date
    ? date.toLocaleString("de-CH", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Zurich",
      })
    : "–";
}

export function Badge({ status, lang }: { status: TicketStatusEnum; lang: Lang }) {
  return <span className={`badge ${STATUS[status].cls}`}>{STATUS[status][lang]}</span>;
}

export function ImpactBadge({
  impact,
  lang,
}: {
  impact: TicketImpact | null;
  lang: Lang;
}) {
  const label =
    impact === "BLOCKED"
      ? lang === "en"
        ? "Blocked"
        : "Blockiert"
      : impact === "SLOWED"
        ? lang === "en"
          ? "Slowed down"
          : "Beeinträchtigt"
        : lang === "en"
          ? "Not specified"
          : "Nicht angegeben";

  return (
    <span className={`impact-badge impact-${impact?.toLowerCase() ?? "unspecified"}`}>
      {label}
    </span>
  );
}
