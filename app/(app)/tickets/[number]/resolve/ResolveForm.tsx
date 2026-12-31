"use client";

import { useActionState, useState } from "react";
import { resolveTicketAction, type FormState } from "../../actions";
import {
  hasResolutionSuggestion,
  RESOLUTION_MAX_LENGTH,
  resolutionSuggestions,
  toggleResolutionSuggestion,
} from "../../ResolutionSuggestions";

export default function ResolveForm({
  ticketNumber,
  category,
  description,
  lang,
}: {
  ticketNumber: number;
  category: string;
  description: string;
  lang: "de" | "en";
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    resolveTicketAction,
    {},
  );
  const [outcome, setOutcome] = useState("action_taken");
  const [resolution, setResolution] = useState("");
  const suggestions = resolutionSuggestions(category, description);
  const isAtSuggestionLimit = suggestions.some(
    (suggestion) =>
      !hasResolutionSuggestion(resolution, suggestion) &&
      toggleResolutionSuggestion(resolution, suggestion).length > RESOLUTION_MAX_LENGTH,
  );
  const t = (de: string, en: string) => (lang === "en" ? en : de);

  const radio = (value: string, label: string) => (
    <label>
      <input
        type="radio"
        name="outcome"
        value={value}
        checked={outcome === value}
        onChange={() => setOutcome(value)}
      />
      <span>{label}</span>
    </label>
  );

  return (
    <form action={action}>
      <input type="hidden" name="ticketNumber" value={ticketNumber} />
      <div className="incident-details">
        <div className="incident-details-header">
          <span>{t("Ergebnis", "Outcome")}</span>
        </div>
        <fieldset className="resolve-outcomes">
          <legend>
            {t("Was ist passiert?", "What happened?")} <span className="required">*</span>
          </legend>
          {radio(
            "action_taken",
            t(
              "Ich habe eine Massnahme zur Lösung des Problems durchgeführt.",
              "I took action to resolve the problem.",
            ),
          )}
          {radio(
            "external",
            t(
              "Ich habe eine externe Person oder ein anderes Team informiert.",
              "I informed an external person or team.",
            ),
          )}
          {radio(
            "self_resolved",
            t(
              "Das Problem hat sich von selbst gelöst; es war keine Massnahme nötig.",
              "The problem resolved itself; no action was needed.",
            ),
          )}
        </fieldset>
        {outcome === "action_taken" && (
          <div className="field">
            <label htmlFor="resolution">
              {t(
                "Was hast du getan, um das Problem zu lösen?",
                "What did you do to fix the problem?",
              )}{" "}
              <span className="required">*</span>
            </label>
            {suggestions.length > 0 && (
              <>
                <small>
                  {t("Mehrere Massnahmen auswählen", "Select multiple actions")}
                </small>
                <div
                  className="problem-recommendations"
                  aria-label={t("Mögliche Lösungen", "Possible solutions")}
                >
                  {suggestions.map((suggestion) => {
                    const selected = hasResolutionSuggestion(resolution, suggestion);
                    return (
                      <button
                        key={suggestion}
                        type="button"
                        className={`problem-recommendation${selected ? " active" : ""}`}
                        aria-pressed={selected}
                        disabled={
                          !selected &&
                          toggleResolutionSuggestion(resolution, suggestion).length >
                            RESOLUTION_MAX_LENGTH
                        }
                        onClick={() =>
                          setResolution((current) =>
                            toggleResolutionSuggestion(current, suggestion),
                          )
                        }
                      >
                        {suggestion}
                      </button>
                    );
                  })}
                </div>
                {isAtSuggestionLimit && (
                  <small>
                    {t(
                      "Kürze die Beschreibung, um weitere Massnahmen auszuwählen.",
                      "Shorten the description to select more actions.",
                    )}
                  </small>
                )}
              </>
            )}
            <textarea
              id="resolution"
              name="resolution"
              value={resolution}
              onChange={(event) => setResolution(event.target.value)}
              minLength={5}
              maxLength={RESOLUTION_MAX_LENGTH}
              placeholder={t(
                "Beschreibe die durchgeführten Massnahmen …",
                "Describe the actions you took …",
              )}
              required
            />
          </div>
        )}
        {outcome === "external" && (
          <div className="field">
            <label htmlFor="target">
              {t("Informierte Person oder Team", "Person or team informed")}{" "}
              <span className="required">*</span>
            </label>
            <input id="target" name="target" maxLength={120} required />
          </div>
        )}
      </div>
      {outcome === "self_resolved" && (
        <div className="notice">
          {t(
            "Beim Speichern wird das Ereignis als gelöst markiert. Es bleibt gelöst, bis es explizit geschlossen wird.",
            "The incident will be marked resolved when saved. It stays resolved until it is explicitly closed.",
          )}
        </div>
      )}
      {state.error && (
        <div className="notice" role="alert">
          {state.error}
        </div>
      )}
      <div className="andon-submit">
        <button className="btn primary" type="submit" disabled={pending}>
          {t("Lösung speichern", "Save resolution")}
        </button>
      </div>
    </form>
  );
}
