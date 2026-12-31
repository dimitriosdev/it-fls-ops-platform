"use client";

import { useRef, useState } from "react";
import { problemRecommendations } from "../TicketSuggestions";

export default function TicketDescriptionEditor({
  value,
  label,
  device,
  lang,
  disabled,
}: {
  value: string;
  label: string;
  device: string;
  lang: "de" | "en";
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
        {problemRecommendations(device).map((recommendation) => (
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
