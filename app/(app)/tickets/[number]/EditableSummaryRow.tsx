"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import TicketFieldForm, { type EditableField } from "./TicketFieldForm";

export default function EditableSummaryRow({
  ticketNumber,
  field,
  label,
  value,
  display,
  editable,
  lang,
  devices,
  hierarchy,
  device,
}: {
  ticketNumber: number;
  field: EditableField;
  label: string;
  value: string;
  display?: ReactNode;
  editable: boolean;
  lang: "de" | "en";
  devices: string[];
  hierarchy: WorkplaceHierarchy;
  device: string;
}) {
  const [editing, setEditing] = useState(false);
  const labelId = useId();
  const valueId = useId();

  return (
    <div className="ticket-summary-row">
      <dt id={labelId}>{label}</dt>
      <dd>
        {editing ? (
          <TicketFieldForm
            ticketNumber={ticketNumber}
            field={field}
            value={value}
            label={label}
            lang={lang}
            devices={devices}
            hierarchy={hierarchy}
            device={device}
            onClose={() => setEditing(false)}
          />
        ) : editable ? (
          <button
            id={valueId}
            className="ticket-summary-editable"
            type="button"
            aria-labelledby={`${labelId} ${valueId}`}
            title={lang === "en" ? "Click to edit" : "Zum Bearbeiten anklicken"}
            onClick={() => setEditing(true)}
          >
            {display ?? value}
            <span className="ticket-edit-hint">
              {lang === "en" ? " (click to edit)" : " (zum Bearbeiten anklicken)"}
            </span>
          </button>
        ) : (
          (display ?? value)
        )}
      </dd>
    </div>
  );
}
