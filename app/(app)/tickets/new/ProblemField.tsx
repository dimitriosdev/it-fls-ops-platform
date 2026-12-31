"use client";

import { useRef } from "react";
import { problemRecommendations } from "../TicketSuggestions";

export type WorkImpact = "SLOWED" | "BLOCKED";

export default function ProblemField({
  device,
  description,
  selectedRecommendation,
  impact,
  lang,
  pending,
  onDescriptionChange,
  onRecommendationSelect,
  onImpactChange,
  onClear,
}: {
  device: string | null;
  description: string;
  selectedRecommendation: string | null;
  impact: WorkImpact | null;
  lang: "de" | "en";
  pending: boolean;
  onDescriptionChange: (value: string) => void;
  onRecommendationSelect: (recommendation: string) => void;
  onImpactChange: (impact: WorkImpact) => void;
  onClear: () => void;
}) {
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const recommendations = problemRecommendations(device);

  const clear = () => {
    onClear();
    requestAnimationFrame(() => descriptionRef.current?.focus());
  };

  return (
    <div className="field problem-field">
      <div className="problem-field-header">
        <label htmlFor="description">
          {t("Beschreibung", "Description")} <span className="required">*</span>
        </label>
        <fieldset className="andon-impact">
          <legend className="andon-impact-legend">
            {t("Auswirkung", "Work impact")} <span className="required">*</span>
          </legend>
          <div className="andon-submit-options">
            <label title={t("Beeinträchtigt", "Slowed down")}>
              <input
                type="radio"
                name="impact"
                value="SLOWED"
                required
                checked={impact === "SLOWED"}
                onChange={() => onImpactChange("SLOWED")}
                disabled={pending}
              />
              <span className="andon-light" aria-hidden="true" />
              <strong className="andon-option-label">
                {t("Beeinträchtigt", "Slowed down")}
              </strong>
            </label>
            <label title={t("Blockiert", "Blocked")}>
              <input
                type="radio"
                name="impact"
                value="BLOCKED"
                required
                checked={impact === "BLOCKED"}
                onChange={() => onImpactChange("BLOCKED")}
                disabled={pending}
              />
              <span className="andon-light" aria-hidden="true" />
              <strong className="andon-option-label">{t("Blockiert", "Blocked")}</strong>
            </label>
          </div>
        </fieldset>
      </div>
      {recommendations.length > 0 && (
        <div
          className="problem-recommendations"
          aria-label={t("Häufige Probleme", "Common problems")}
        >
          {recommendations.map((recommendation) => (
            <button
              key={recommendation}
              type="button"
              className={`problem-recommendation${selectedRecommendation === recommendation ? " active" : ""}`}
              aria-pressed={selectedRecommendation === recommendation}
              onClick={() => {
                onRecommendationSelect(recommendation);
                requestAnimationFrame(() => descriptionRef.current?.focus());
              }}
            >
              {recommendation}
            </button>
          ))}
        </div>
      )}
      <div className="description-input-wrap">
        <textarea
          id="description"
          ref={descriptionRef}
          name="description"
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          required
          minLength={5}
          maxLength={500}
          placeholder={t(
            "Bitte beschreibe das Problem so genau wie möglich …",
            "Please describe the problem as precisely as possible …",
          )}
        />
        {description && (
          <button
            className="field-clear"
            type="button"
            aria-label={t("Beschreibung löschen", "Clear description")}
            title={t("Beschreibung löschen", "Clear description")}
            onClick={clear}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
