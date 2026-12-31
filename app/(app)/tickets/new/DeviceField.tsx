"use client";

import { useRef, useState } from "react";
import { matchingDevices } from "../TicketSuggestions";

export type DeviceFieldProps = {
  categories: string[];
  lang: "de" | "en";
  value: string;
  selected: string | null;
  submittedValue: string;
  onChange: (value: string) => void;
  onSelect: (device: string) => void;
  onClear: () => void;
};

export default function DeviceField({
  categories,
  lang,
  value,
  selected,
  submittedValue,
  onChange,
  onSelect,
  onClear,
}: DeviceFieldProps) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dismissed, setDismissed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const matches = !selected && !dismissed ? matchingDevices(categories, value) : [];

  const clear = () => {
    onClear();
    setActiveIndex(-1);
    setDismissed(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className="field category-field">
      <label htmlFor="category">
        {t("Gerät", "Device")} <span className="required">*</span>
      </label>
      <div className="category-search">
        <input
          ref={inputRef}
          id="category"
          value={value}
          required
          autoComplete="off"
          maxLength={120}
          role="combobox"
          placeholder={t("Nach Gerät suchen …", "Search for a device …")}
          aria-autocomplete="list"
          aria-expanded={matches.length > 0}
          aria-haspopup="listbox"
          aria-controls={matches.length > 0 ? "category-suggestions" : undefined}
          aria-activedescendant={
            activeIndex >= 0 ? `category-suggestion-${activeIndex}` : undefined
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
            aria-label={t("Gerät löschen", "Clear device")}
            title={t("Gerät löschen", "Clear device")}
            onClick={clear}
          >
            ×
          </button>
        )}
        {matches.length > 0 && (
          <div
            id="category-suggestions"
            className="category-suggestions"
            role="listbox"
            aria-label={t("Gerätevorschläge", "Device suggestions")}
          >
            {matches.map((category, index) => (
              <button
                id={`category-suggestion-${index}`}
                key={category}
                className={`category-suggestion${activeIndex === index ? " active" : ""}`}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                tabIndex={-1}
                onClick={() => onSelect(category)}
              >
                {category}
              </button>
            ))}
          </div>
        )}
      </div>
      <input type="hidden" name="category" value={submittedValue} />
    </div>
  );
}
