"use client";

import { useActionState, useState } from "react";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";
import { createTicketAction, type FormState } from "../actions";
import {
  deviceForQuery,
  matchingDevices,
  type WorkplaceSuggestion,
} from "../TicketSuggestions";
import DeviceField from "./DeviceField";
import ProblemField, { type WorkImpact } from "./ProblemField";
import TicketSummary from "./TicketSummary";
import WorkplaceField from "./WorkplaceField";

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
  const [deviceQuery, setDeviceQuery] = useState("");
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [selectedRecommendation, setSelectedRecommendation] = useState<string | null>(
    null,
  );
  const [impact, setImpact] = useState<WorkImpact | null>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(
    createTicketAction,
    {},
  );

  const t = (de: string, en: string) => (lang === "en" ? en : de);
  const deviceMatches = matchingDevices(categories, deviceQuery);
  const deviceForSubmission =
    deviceForQuery(categories, deviceQuery, selectedDevice, deviceMatches) ?? "Other";
  const exactDevice = categories.find(
    (category) => category.toLowerCase() === deviceQuery.trim().toLowerCase(),
  );

  const clearWorkplace = () => {
    setWorkplaceQuery("");
    setSelectedWorkplace(null);
  };

  const changeDevice = (value: string) => {
    setDeviceQuery(value);
    setSelectedDevice(null);
    setDescription("");
    setSelectedRecommendation(null);
  };

  const clearDevice = () => {
    setDeviceQuery("");
    setSelectedDevice(null);
    setDescription("");
    setSelectedRecommendation(null);
  };

  const selectDevice = (device: string) => {
    setDeviceQuery(device);
    setSelectedDevice(device);
    setDescription("");
    setSelectedRecommendation(null);
  };

  const changeDescription = (value: string) => {
    setDescription(value);
    setSelectedRecommendation(null);
  };

  const selectRecommendation = (recommendation: string) => {
    setSelectedRecommendation(recommendation);
    setDescription(recommendation === "Other" ? "" : recommendation);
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
        <WorkplaceField
          hierarchy={workplaceHierarchy}
          lang={lang}
          value={workplaceQuery}
          selected={selectedWorkplace}
          onChange={(value) => {
            setWorkplaceQuery(value);
            setSelectedWorkplace(null);
          }}
          onSelect={(suggestion) => {
            setWorkplaceQuery(suggestion.workplace);
            setSelectedWorkplace(suggestion);
          }}
          onClear={clearWorkplace}
        />
      </div>
      <div className="incident-details">
        <div className="incident-details-header">
          <span>{t("Was", "What")}</span>
        </div>
        <DeviceField
          categories={categories}
          lang={lang}
          value={deviceQuery}
          selected={selectedDevice}
          submittedValue={deviceForSubmission}
          onChange={changeDevice}
          onSelect={selectDevice}
          onClear={clearDevice}
        />
        <ProblemField
          device={deviceForSubmission}
          description={description}
          selectedRecommendation={selectedRecommendation}
          impact={impact}
          lang={lang}
          pending={pending}
          onDescriptionChange={changeDescription}
          onRecommendationSelect={selectRecommendation}
          onImpactChange={setImpact}
          onClear={() => {
            setDescription("");
            setSelectedRecommendation(null);
          }}
        />
      </div>
      <TicketSummary
        workplaceQuery={workplaceQuery}
        selectedWorkplace={selectedWorkplace}
        deviceQuery={deviceQuery}
        selectedDevice={selectedDevice}
        exactDevice={exactDevice}
        description={description}
        impact={impact}
        lang={lang}
      />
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
