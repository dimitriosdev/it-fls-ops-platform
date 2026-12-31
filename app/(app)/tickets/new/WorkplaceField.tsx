"use client";

import { useMemo, useRef, useState } from "react";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import {
  matchingWorkplaces,
  workplaceSuggestions,
  type WorkplaceSuggestion,
} from "../TicketSuggestions";

export type WorkPlaceFieldProps = {
  hierarchy: WorkplaceHierarchy;
  lang: "de" | "en";
  value: string;
  selected: WorkplaceSuggestion | null;
  onChange: (value: string) => void;
  onSelect: (suggestion: WorkplaceSuggestion) => void;
  onClear: () => void;
};

export default function WorkplaceField({
  hierarchy,
  lang,
  value,
  selected,
  onChange,
  onSelect,
  onClear,
}: WorkPlaceFieldProps) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dismissed, setDismissed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const suggestions = useMemo(() => workplaceSuggestions(hierarchy), [hierarchy]);
  const matches = !selected && !dismissed ? matchingWorkplaces(suggestions, value) : [];

  const clear = () => {
    onClear();
    setActiveIndex(-1);
    setDismissed(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className="field workplace-field">
      <label htmlFor="workplace">
        {t("Wo", "Where")} <span className="required">*</span>
      </label>
      <div className="workplace-search">
        <input
          ref={inputRef}
          id="workplace"
          name="workplace"
          value={value}
          required
          autoComplete="off"
          maxLength={200}
          role="combobox"
          placeholder={t(
            "Arbeitsplatz eingeben oder suchen …",
            "Type or search for a workplace …",
          )}
          aria-autocomplete="list"
          aria-expanded={matches.length > 0}
          aria-haspopup="listbox"
          aria-controls={matches.length > 0 ? "workplace-suggestions" : undefined}
          aria-activedescendant={
            activeIndex >= 0 ? `workplace-suggestion-${activeIndex}` : undefined
          }
          onChange={(event) => {
            onChange(event.target.value);
            setActiveIndex(-1);
            setDismissed(false);
          }}
          onKeyDown={(event) => {
            if (matches.length === 0) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((index) => (index >= matches.length - 1 ? 0 : index + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((index) => (index <= 0 ? matches.length - 1 : index - 1));
            } else if (event.key === "Enter" && activeIndex >= 0) {
              event.preventDefault();
              onSelect(matches[activeIndex]);
            } else if (event.key === "Escape") {
              setActiveIndex(-1);
              setDismissed(true);
            }
          }}
        />
        {value && (
          <button
            className="field-clear"
            type="button"
            aria-label={t("Arbeitsplatz löschen", "Clear workplace")}
            title={t("Arbeitsplatz löschen", "Clear workplace")}
            onClick={clear}
          >
            ×
          </button>
        )}
        {matches.length > 0 && (
          <div
            id="workplace-suggestions"
            className="workplace-suggestions"
            role="listbox"
            aria-label={t("Arbeitsplatzvorschläge", "Workplace suggestions")}
          >
            {matches.map((suggestion, index) => (
              <button
                id={`workplace-suggestion-${index}`}
                key={suggestion.path}
                className={`workplace-suggestion${activeIndex === index ? " active" : ""}`}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                tabIndex={-1}
                onClick={() => onSelect(suggestion)}
              >
                <span>{suggestion.workplace}</span>
                <small>{suggestion.path}</small>
              </button>
            ))}
          </div>
        )}
      </div>
      {selected && (
        <>
          <input type="hidden" name="location" value={selected.location} />
          <input type="hidden" name="department" value={selected.department} />
          <input type="hidden" name="group" value={selected.group} />
        </>
      )}
    </div>
  );
}
