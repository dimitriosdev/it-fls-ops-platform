"use client";

import { useMemo, useRef, useState, useId } from "react";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import {
  deviceForQuery,
  matchingDevices,
  matchingWorkplaces,
  workplaceSuggestions,
} from "../TicketSuggestions";

export type SuggestionField = "workplace" | "category";

export default function TicketSuggestionEditor({
  field,
  value,
  label,
  lang,
  devices,
  hierarchy,
  disabled,
}: {
  field: SuggestionField;
  value: string;
  label: string;
  lang: "de" | "en";
  devices: string[];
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
  const deviceMatches =
    field === "category" && !selected && !dismissed
      ? matchingDevices(devices, query)
      : [];
  const options =
    field === "workplace" ? places.map((place) => place.path) : deviceMatches;
  const submittedValue =
    field === "category" && query === value && !selected
      ? value
      : field === "category"
        ? (deviceForQuery(devices, query, selected, deviceMatches) ?? "Other")
        : query;
  const isWorkplace = field === "workplace";
  const prefix = isWorkplace ? "workplace" : "category";

  const select = (index: number) => {
    setQuery(options[index]);
    setSelected(options[index]);
    setActive(-1);
  };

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
