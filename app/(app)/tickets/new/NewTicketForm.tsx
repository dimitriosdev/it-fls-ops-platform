"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import { createTicketAction, type FormState } from "../actions";
import {
  categoryForQuery,
  matchingCategories,
  matchingWorkplaces,
  problemRecommendations,
  workplaceSuggestions as getWorkplaceSuggestions,
  type WorkplaceSuggestion,
} from "../TicketSuggestions";

export default function NewTicketForm({
  workplaceHierarchy,
  categories,
  lang,
}: {
  workplaceHierarchy: WorkplaceHierarchy;
  categories: string[];
  lang: "de" | "en";
}) {
  const [workplaceQuery, setWorkplaceQuery] = useState("");
  const [selectedWorkplace, setSelectedWorkplace] = useState<WorkplaceSuggestion | null>(
    null,
  );
  const [categoryQuery, setCategoryQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [selectedRecommendation, setSelectedRecommendation] = useState<string | null>(
    null,
  );
  const [impact, setImpact] = useState<"SLOWED" | "BLOCKED" | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const workplaceRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLInputElement>(null);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(-1);
  const [categorySuggestionsDismissed, setCategorySuggestionsDismissed] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(
    createTicketAction,
    {},
  );
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const workplaceSuggestions = useMemo(
    () => getWorkplaceSuggestions(workplaceHierarchy),
    [workplaceHierarchy],
  );
  const matchingSuggestions =
    !selectedWorkplace && !suggestionsDismissed
      ? matchingWorkplaces(workplaceSuggestions, workplaceQuery)
      : [];
  const matchingCategorySuggestions =
    !selectedCategory && !categorySuggestionsDismissed
      ? matchingCategories(categories, categoryQuery)
      : [];
  const exactCategory = categories.find(
    (category) => category.toLowerCase() === categoryQuery.trim().toLowerCase(),
  );
  const categoryForSubmission = categoryForQuery(
    categories,
    categoryQuery,
    selectedCategory,
    matchingCategorySuggestions,
  );
  const recommendations = problemRecommendations(categoryForSubmission);
  const hasSummaryContent = Boolean(
    workplaceQuery.trim() || categoryQuery.trim() || description.trim() || impact,
  );
  const clearWorkplace = () => {
    setWorkplaceQuery("");
    setSelectedWorkplace(null);
    setActiveSuggestionIndex(-1);
    setSuggestionsDismissed(false);
    requestAnimationFrame(() => workplaceRef.current?.focus());
  };
  const clearCategory = () => {
    setCategoryQuery("");
    setSelectedCategory(null);
    setDescription("");
    setSelectedRecommendation(null);
    setActiveCategoryIndex(-1);
    setCategorySuggestionsDismissed(false);
    requestAnimationFrame(() => categoryRef.current?.focus());
  };
  const clearDescription = () => {
    setDescription("");
    setSelectedRecommendation(null);
    requestAnimationFrame(() => descriptionRef.current?.focus());
  };
  const selectSuggestion = (suggestion: WorkplaceSuggestion) => {
    setWorkplaceQuery(suggestion.workplace);
    setSelectedWorkplace(suggestion);
    setActiveSuggestionIndex(-1);
  };
  const selectCategory = (category: string) => {
    setCategoryQuery(category);
    setSelectedCategory(category);
    setDescription("");
    setSelectedRecommendation(null);
    setActiveCategoryIndex(-1);
  };
  const selectRecommendation = (recommendation: string) => {
    setSelectedRecommendation(recommendation);
    if (recommendation === "Other") {
      setDescription("");
      requestAnimationFrame(() => descriptionRef.current?.focus());
    } else {
      setDescription(recommendation);
      requestAnimationFrame(() => descriptionRef.current?.focus());
    }
  };

  return (
    <form
      action={action}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
        }
      }}
    >
      <div className="formgrid">
        <div className="field workplace-field">
          <label htmlFor="workplace">
            {t("Wo", "Where")} <span className="required">*</span>
          </label>
          <div className="workplace-search">
            <input
              ref={workplaceRef}
              id="workplace"
              name="workplace"
              value={workplaceQuery}
              required
              autoComplete="off"
              maxLength={200}
              role="combobox"
              placeholder={t(
                "Arbeitsplatz eingeben oder suchen …",
                "Type or search for a workplace …",
              )}
              aria-autocomplete="list"
              aria-expanded={matchingSuggestions.length > 0}
              aria-haspopup="listbox"
              aria-controls={
                matchingSuggestions.length > 0 ? "workplace-suggestions" : undefined
              }
              aria-activedescendant={
                activeSuggestionIndex >= 0
                  ? `workplace-suggestion-${activeSuggestionIndex}`
                  : undefined
              }
              onChange={(event) => {
                setWorkplaceQuery(event.target.value);
                setSelectedWorkplace(null);
                setActiveSuggestionIndex(-1);
                setSuggestionsDismissed(false);
              }}
              onKeyDown={(event) => {
                if (matchingSuggestions.length === 0) return;
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveSuggestionIndex((index) =>
                    index >= matchingSuggestions.length - 1 ? 0 : index + 1,
                  );
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveSuggestionIndex((index) =>
                    index <= 0 ? matchingSuggestions.length - 1 : index - 1,
                  );
                } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
                  event.preventDefault();
                  selectSuggestion(matchingSuggestions[activeSuggestionIndex]);
                } else if (event.key === "Escape") {
                  setActiveSuggestionIndex(-1);
                  setSuggestionsDismissed(true);
                }
              }}
            />
            {workplaceQuery && (
              <button
                className="field-clear"
                type="button"
                aria-label={t("Arbeitsplatz löschen", "Clear workplace")}
                title={t("Arbeitsplatz löschen", "Clear workplace")}
                onClick={clearWorkplace}
              >
                ×
              </button>
            )}
            {matchingSuggestions.length > 0 && (
              <div
                id="workplace-suggestions"
                className="workplace-suggestions"
                role="listbox"
                aria-label={t("Arbeitsplatzvorschläge", "Workplace suggestions")}
              >
                {matchingSuggestions.map((suggestion, index) => (
                  <button
                    id={`workplace-suggestion-${index}`}
                    key={suggestion.path}
                    className={`workplace-suggestion${activeSuggestionIndex === index ? " active" : ""}`}
                    type="button"
                    role="option"
                    aria-selected={activeSuggestionIndex === index}
                    tabIndex={-1}
                    onClick={() => selectSuggestion(suggestion)}
                  >
                    <span>{suggestion.workplace}</span>
                    <small>{suggestion.path}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
          {!selectedWorkplace ? null : (
            <>
              <input type="hidden" name="location" value={selectedWorkplace.location} />
              <input
                type="hidden"
                name="department"
                value={selectedWorkplace.department}
              />
              <input type="hidden" name="group" value={selectedWorkplace.group} />
            </>
          )}
        </div>
      </div>
      <div className="incident-details">
        <div className="incident-details-header">
          <span>{t("Was", "What")}</span>
        </div>
        <div className="field category-field">
          <label htmlFor="category">
            {t("Gerät", "Device")} <span className="required">*</span>
          </label>
          <div className="category-search">
            <input
              ref={categoryRef}
              id="category"
              value={categoryQuery}
              required
              autoComplete="off"
              maxLength={80}
              role="combobox"
              placeholder={t("Nach Gerät suchen …", "Search for a device …")}
              aria-autocomplete="list"
              aria-expanded={matchingCategorySuggestions.length > 0}
              aria-haspopup="listbox"
              aria-controls={
                matchingCategorySuggestions.length > 0
                  ? "category-suggestions"
                  : undefined
              }
              aria-activedescendant={
                activeCategoryIndex >= 0
                  ? `category-suggestion-${activeCategoryIndex}`
                  : undefined
              }
              onChange={(event) => {
                setCategoryQuery(event.target.value);
                setSelectedCategory(null);
                setDescription("");
                setSelectedRecommendation(null);
                setActiveCategoryIndex(-1);
                setCategorySuggestionsDismissed(false);
              }}
              onKeyDown={(event) => {
                if (matchingCategorySuggestions.length === 0) return;
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActiveCategoryIndex((index) =>
                    index >= matchingCategorySuggestions.length - 1 ? 0 : index + 1,
                  );
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActiveCategoryIndex((index) =>
                    index <= 0 ? matchingCategorySuggestions.length - 1 : index - 1,
                  );
                } else if (event.key === "Enter" && activeCategoryIndex >= 0) {
                  event.preventDefault();
                  selectCategory(matchingCategorySuggestions[activeCategoryIndex]);
                } else if (event.key === "Escape") {
                  setActiveCategoryIndex(-1);
                  setCategorySuggestionsDismissed(true);
                }
              }}
            />
            {categoryQuery && (
              <button
                className="field-clear"
                type="button"
                aria-label={t("Gerät löschen", "Clear device")}
                title={t("Gerät löschen", "Clear device")}
                onClick={clearCategory}
              >
                ×
              </button>
            )}
            {matchingCategorySuggestions.length > 0 && (
              <div
                id="category-suggestions"
                className="category-suggestions"
                role="listbox"
                aria-label={t("Gerätevorschläge", "Device suggestions")}
              >
                {matchingCategorySuggestions.map((category, index) => (
                  <button
                    id={`category-suggestion-${index}`}
                    key={category}
                    className={`category-suggestion${activeCategoryIndex === index ? " active" : ""}`}
                    type="button"
                    role="option"
                    aria-selected={activeCategoryIndex === index}
                    tabIndex={-1}
                    onClick={() => selectCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}
          </div>
          <input type="hidden" name="category" value={categoryForSubmission ?? "Other"} />
        </div>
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
                    onChange={() => setImpact("SLOWED")}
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
                    onChange={() => setImpact("BLOCKED")}
                    disabled={pending}
                  />
                  <span className="andon-light" aria-hidden="true" />
                  <strong className="andon-option-label">
                    {t("Blockiert", "Blocked")}
                  </strong>
                </label>
              </div>
            </fieldset>
          </div>
          {categoryForSubmission && recommendations.length > 0 && (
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
                  onClick={() => selectRecommendation(recommendation)}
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
              onChange={(event) => {
                setDescription(event.target.value);
                setSelectedRecommendation(null);
              }}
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
                onClick={clearDescription}
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>
      <section
        className={`incident-summary${hasSummaryContent ? "" : " is-empty"}`}
        aria-label={t("Ticketübersicht", "Ticket summary")}
      >
        <div className="incident-summary-header">
          <span>{t("Ticketübersicht", "Ticket summary")}</span>
          <small>
            {workplaceQuery.trim() &&
            categoryQuery.trim() &&
            description.trim().length >= 5 &&
            impact
              ? t("Bereit zum Senden", "Ready to submit")
              : t("Wird ausgefüllt", "In progress")}
          </small>
        </div>
        {hasSummaryContent && (
          <dl className="incident-summary-items">
            {workplaceQuery.trim() && (
              <div>
                <dt>{t("Wo", "Where")}</dt>
                <dd>{selectedWorkplace?.path ?? workplaceQuery.trim()}</dd>
              </div>
            )}
            {categoryQuery.trim() && (
              <div>
                <dt>{t("Gerät", "Device")}</dt>
                <dd>{selectedCategory ?? exactCategory ?? categoryQuery.trim()}</dd>
              </div>
            )}
            {description.trim() && (
              <div>
                <dt>{t("Beschreibung", "Description")}</dt>
                <dd>{description.trim()}</dd>
              </div>
            )}
            {impact && (
              <div>
                <dt>{t("Auswirkung", "Impact")}</dt>
                <dd className={`summary-impact summary-impact-${impact.toLowerCase()}`}>
                  {impact === "BLOCKED"
                    ? t("Blockiert", "Blocked")
                    : t("Beeinträchtigt", "Slowed down")}
                </dd>
              </div>
            )}
          </dl>
        )}
      </section>
      {state.error && (
        <div className="notice" role="alert">
          {state.error}
        </div>
      )}
      <div className="andon-submit">
        <button className="btn primary" type="submit" disabled={pending}>
          {pending
            ? t("Wird gesendet …", "Submitting …")
            : t("Ticket erstellen", "Submit ticket")}
        </button>
      </div>
    </form>
  );
}
