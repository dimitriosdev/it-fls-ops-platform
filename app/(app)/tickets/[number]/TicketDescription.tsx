"use client";

import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { TicketImpact } from "@/src/generated/prisma/enums";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import { ImpactBadge } from "../../_components/ui";
import { updateReporterTicketDetailsAction, type FormState } from "../actions";
import {
  categoryForQuery,
  matchingCategories,
  matchingWorkplaces,
  problemRecommendations,
  workplaceSuggestions,
} from "../TicketSuggestions";

type EditableField = "workplace" | "category" | "description" | "impact";
type Lang = "de" | "en";

function SuggestionEditor({
  field,
  value,
  label,
  lang,
  categories,
  hierarchy,
  disabled,
}: {
  field: "workplace" | "category";
  value: string;
  label: string;
  lang: Lang;
  categories: string[];
  hierarchy: WorkplaceHierarchy;
  disabled: boolean;
}) {
  const [query, setQuery] = useState(value);
  const [selected, setSelected] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const allWorkplaces = useMemo(() => workplaceSuggestions(hierarchy), [hierarchy]);
  const places =
    field === "workplace" && !selected && !dismissed
      ? matchingWorkplaces(allWorkplaces, query)
      : [];
  const devices =
    field === "category" && !selected && !dismissed
      ? matchingCategories(categories, query)
      : [];
  const options = field === "workplace" ? places.map((place) => place.path) : devices;
  const submittedValue =
    field === "category" && query === value && !selected
      ? value
      : field === "category"
        ? (categoryForQuery(categories, query, selected, devices) ?? "Other")
        : query;
  const select = (index: number) => {
    setQuery(options[index]);
    setSelected(options[index]);
    setActive(-1);
  };
  const isWorkplace = field === "workplace";
  const prefix = isWorkplace ? "workplace" : "category";

  return (
    <div className={`${prefix}-search`}>
      <input type="hidden" name="value" value={submittedValue} />
      <input
        ref={inputRef}
        data-ticket-editor
        aria-label={label}
        value={query}
        disabled={disabled}
        maxLength={isWorkplace ? 200 : 120}
        required
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={options.length > 0}
        aria-controls={options.length ? listId : undefined}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder={
          isWorkplace
            ? lang === "en"
              ? "Type or search for a workplace …"
              : "Arbeitsplatz eingeben oder suchen …"
            : lang === "en"
              ? "Search for a device …"
              : "Nach Gerät suchen …"
        }
        onChange={(event) => {
          setQuery(event.target.value);
          setSelected(null);
          setDismissed(false);
          setActive(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            if (active >= 0) select(active);
          } else if (options.length && event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => (index >= options.length - 1 ? 0 : index + 1));
          } else if (options.length && event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => (index <= 0 ? options.length - 1 : index - 1));
          } else if (event.key === "Escape") {
            setActive(-1);
            setDismissed(true);
          }
        }}
      />
      {query && (
        <button
          className="ticket-field-clear"
          type="button"
          disabled={disabled}
          aria-label={
            isWorkplace
              ? lang === "en"
                ? "Clear workplace"
                : "Arbeitsplatz löschen"
              : lang === "en"
                ? "Clear device"
                : "Gerät löschen"
          }
          onClick={() => {
            setQuery("");
            setSelected(null);
            setDismissed(false);
            setActive(-1);
            inputRef.current?.focus();
          }}
        >
          ×
        </button>
      )}
      {options.length > 0 && (
        <div
          id={listId}
          className={`${prefix}-suggestions`}
          role="listbox"
          aria-label={
            isWorkplace
              ? lang === "en"
                ? "Workplace suggestions"
                : "Arbeitsplatzvorschläge"
              : lang === "en"
                ? "Device suggestions"
                : "Gerätevorschläge"
          }
        >
          {options.map((option, index) => (
            <button
              id={`${listId}-${index}`}
              key={option}
              className={`${prefix}-suggestion${active === index ? " active" : ""}`}
              type="button"
              disabled={disabled}
              role="option"
              aria-selected={active === index}
              tabIndex={-1}
              onClick={() => select(index)}
            >
              {isWorkplace ? (
                <>
                  <span>{places[index].workplace}</span>
                  <small>{option}</small>
                </>
              ) : (
                option
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DescriptionEditor({
  value,
  label,
  category,
  lang,
  disabled,
}: {
  value: string;
  label: string;
  category: string;
  lang: Lang;
  disabled: boolean;
}) {
  const [description, setDescription] = useState(value);
  const [selected, setSelected] = useState<string | null>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  return (
    <>
      <div
        className="problem-recommendations"
        aria-label={lang === "en" ? "Common problems" : "Häufige Probleme"}
      >
        {problemRecommendations(category).map((recommendation) => (
          <button
            key={recommendation}
            className={`problem-recommendation${selected === recommendation ? " active" : ""}`}
            type="button"
            disabled={disabled}
            aria-pressed={selected === recommendation}
            onClick={() => {
              setSelected(recommendation);
              setDescription(recommendation === "Other" ? "" : recommendation);
              textarea.current?.focus();
            }}
          >
            {recommendation}
          </button>
        ))}
      </div>
      <div className="ticket-description-input">
        <textarea
          ref={textarea}
          data-ticket-editor
          aria-label={label}
          name="value"
          value={description}
          disabled={disabled}
          onChange={(event) => {
            setDescription(event.target.value);
            setSelected(null);
          }}
          minLength={5}
          maxLength={5000}
          required
        />
        {description && (
          <button
            className="ticket-field-clear"
            type="button"
            disabled={disabled}
            aria-label={lang === "en" ? "Clear description" : "Beschreibung löschen"}
            onClick={() => {
              setDescription("");
              setSelected(null);
              textarea.current?.focus();
            }}
          >
            ×
          </button>
        )}
      </div>
    </>
  );
}

function TicketFieldForm({
  ticketNumber,
  field,
  value,
  label,
  lang,
  categories,
  hierarchy,
  category,
  onClose,
}: {
  ticketNumber: number;
  field: EditableField;
  value: string;
  label: string;
  lang: Lang;
  categories: string[];
  hierarchy: WorkplaceHierarchy;
  category: string;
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
        <DescriptionEditor
          value={value}
          label={label}
          category={category}
          lang={lang}
          disabled={pending}
        />
      ) : (
        <SuggestionEditor
          field={field}
          value={value}
          label={label}
          lang={lang}
          categories={categories}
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

function EditableSummaryRow({
  ticketNumber,
  field,
  label,
  value,
  display,
  editable,
  lang,
  categories,
  hierarchy,
  category,
}: {
  ticketNumber: number;
  field: EditableField;
  label: string;
  value: string;
  display?: ReactNode;
  editable: boolean;
  lang: Lang;
  categories: string[];
  hierarchy: WorkplaceHierarchy;
  category: string;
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
            categories={categories}
            hierarchy={hierarchy}
            category={category}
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
  lang: Lang;
  editable: boolean;
  resolution?: string | null;
  children: ReactNode;
}) {
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const common = {
    ticketNumber,
    editable,
    lang,
    categories,
    hierarchy: workplaceHierarchy,
    category,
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
