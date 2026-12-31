"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import { updateReporterTicketDetailsAction, type FormState } from "../actions";
import { TicketSubmissionStatus } from "../../_components/TicketLiveUpdates";
import TicketDescriptionEditor from "./TicketDescriptionEditor";
import TicketSuggestionEditor, { type SuggestionField } from "./TicketSuggestionEditor";

export type EditableField = "workplace" | "category" | "description" | "impact";

export default function TicketFieldForm({
  ticketNumber,
  field,
  value,
  label,
  lang,
  devices,
  hierarchy,
  device,
  onClose,
}: {
  ticketNumber: number;
  field: EditableField;
  value: string;
  label: string;
  lang: "de" | "en";
  devices: string[];
  hierarchy: WorkplaceHierarchy;
  device: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const t = (de: string, en: string) => (lang === "en" ? en : de);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[data-ticket-editor]")?.focus();
  }, []);

  const [state, action, pending] = useActionState<FormState, FormData>(
    async (previous, formData) => {
      const result = await updateReporterTicketDetailsAction(previous, formData);
      if (!result.error) {
        onClose();
        router.refresh();
      }
      return result;
    },
    {},
  );

  useEffect(() => {
    function dismissOnOutsideClick(event: PointerEvent) {
      if (
        !pending &&
        event.target instanceof Node &&
        !formRef.current?.contains(event.target)
      ) {
        onClose();
      }
    }

    document.addEventListener("pointerdown", dismissOnOutsideClick);
    return () => document.removeEventListener("pointerdown", dismissOnOutsideClick);
  }, [onClose, pending]);

  return (
    <form ref={formRef} action={action} className="ticket-description-form">
      <TicketSubmissionStatus />
      <input type="hidden" name="ticketNumber" value={ticketNumber} />
      <input type="hidden" name="field" value={field} />
      {field === "impact" ? (
        <select
          data-ticket-editor
          aria-label={label}
          name="value"
          defaultValue={value}
          disabled={pending}
          required
        >
          <option value="" disabled>
            {t("Auswirkung auswählen", "Select work impact")}
          </option>
          <option value="SLOWED">{t("Beeinträchtigt", "Slowed down")}</option>
          <option value="BLOCKED">{t("Blockiert", "Blocked")}</option>
        </select>
      ) : field === "description" ? (
        <TicketDescriptionEditor
          value={value}
          label={label}
          device={device}
          lang={lang}
          disabled={pending}
        />
      ) : (
        <TicketSuggestionEditor
          field={field as SuggestionField}
          value={value}
          label={label}
          lang={lang}
          devices={devices}
          hierarchy={hierarchy}
          disabled={pending}
        />
      )}
      {state.error && (
        <p className="ticket-edit-error" role="alert">
          {state.error}
        </p>
      )}
      <div className="ticket-edit-actions">
        <button className="btn" type="button" disabled={pending} onClick={onClose}>
          {t("Abbrechen", "Cancel")}
        </button>
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? t("Speichern …", "Saving …") : t("Speichern", "Save")}
        </button>
      </div>
    </form>
  );
}
