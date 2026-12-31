import assert from "node:assert/strict";
import { test } from "node:test";
import deviceSolutions from "@/src/data/device-solutions.json";
import {
  categoryForQuery,
  matchingCategories,
  matchingWorkplaces,
  problemRecommendations,
  workplaceSuggestions,
} from "./TicketSuggestions";
import {
  hasResolutionSuggestion,
  RESOLUTION_MAX_LENGTH,
  resolutionSuggestions,
  toggleResolutionSuggestion,
} from "./ResolutionSuggestions";

test("workplace search ranks name matches and keeps distinct full paths", () => {
  const places = workplaceSuggestions({
    Zurich: { Receiving: { A: ["Printer 1", "Desk 1"] } },
    Basel: { Receiving: { B: ["Printer 1"] } },
  });
  assert.deepEqual(
    matchingWorkplaces(places, "printer").map((place) => place.path),
    ["Zurich / Receiving / A / Printer 1", "Basel / Receiving / B / Printer 1"],
  );
  assert.deepEqual(
    matchingWorkplaces(places, "basel printer").map((place) => place.path),
    ["Basel / Receiving / B / Printer 1"],
  );
});

test("device search and fallback match ticket creation behavior", () => {
  const categories = ["Label Printer", "Printer", "Other"];
  const matches = matchingCategories(categories, "printer");
  assert.deepEqual(matches, ["Printer", "Label Printer"]);
  assert.equal(categoryForQuery(categories, "printer", null, matches), "Printer");
  assert.equal(categoryForQuery(categories, "print", null), null);
  assert.equal(categoryForQuery(categories, "unknown", null), "Other");
  assert.equal(categoryForQuery(categories, "print", "Label Printer"), "Label Printer");
});

test("problem recommendations use the selected device and fallback for unknown devices", () => {
  assert.ok(problemRecommendations("Monitor").includes("No Display"));
  assert.deepEqual(problemRecommendations("unknown"), problemRecommendations(null));
});

test("resolution suggestions match the device and reported problem", () => {
  assert.deepEqual(resolutionSuggestions("Monitor", "No Display"), [
    "Checked power connection",
    "Checked display cable",
    "Changed input source",
    "Replaced display cable",
    "Replaced monitor",
  ]);
  assert.ok(
    resolutionSuggestions("a4 printer", "paper jam - tray 1").includes(
      "Removed jammed paper",
    ),
  );
  assert.ok(
    resolutionSuggestions("MDE", "Not Scanning").includes("Cleaned scanner window"),
  );
});

test("unmatched descriptions and devices use their Other suggestions", () => {
  assert.deepEqual(resolutionSuggestions("Monitor", "A custom problem"), [
    "Inspected monitor",
    "Performed troubleshooting",
    "Escalated to IT",
  ]);
  assert.deepEqual(resolutionSuggestions("Andon lights", "Missing"), [
    "Checked available stock",
    "Requested replacement",
  ]);
  assert.deepEqual(
    resolutionSuggestions("Monitor", "No Displayed image"),
    resolutionSuggestions("Monitor", "Other"),
  );
});

test("every supplied device and problem resolves to its own solution list", () => {
  for (const [device, problems] of Object.entries(deviceSolutions.IT_Devices)) {
    for (const [problem, solutions] of Object.entries(problems)) {
      assert.deepEqual(resolutionSuggestions(device, problem), solutions);
    }
  }
});

test("multiple resolution suggestions can be selected and removed without losing notes", () => {
  let resolution = "A custom note";
  resolution = toggleResolutionSuggestion(resolution, "Checked power connection");
  resolution = toggleResolutionSuggestion(resolution, "Replaced monitor");
  assert.equal(
    resolution,
    "A custom note\n- Checked power connection\n- Replaced monitor",
  );
  assert.ok(hasResolutionSuggestion(resolution, "Checked power connection"));
  assert.ok(hasResolutionSuggestion(resolution, "Replaced monitor"));
  resolution = toggleResolutionSuggestion(resolution, "Checked power connection");
  assert.equal(resolution, "A custom note\n- Replaced monitor");
  assert.ok(!hasResolutionSuggestion(resolution, "Checked power connection"));
  assert.ok(hasResolutionSuggestion(resolution, "Replaced monitor"));
});

test("edited suggestions become custom text and additions respect the length limit", () => {
  const resolution = "Checked power connection and replaced it\n";
  assert.ok(!hasResolutionSuggestion(resolution, "Checked power connection"));
  assert.equal(
    toggleResolutionSuggestion(resolution, "Checked power connection"),
    `${resolution}- Checked power connection`,
  );
  const almostFull = "x".repeat(RESOLUTION_MAX_LENGTH - 5);
  assert.ok(
    toggleResolutionSuggestion(almostFull, "Replaced monitor").length >
      RESOLUTION_MAX_LENGTH,
  );
});

test("previously entered plain-text actions can still be deselected", () => {
  const resolution = "Checked power connection\nA custom note";
  assert.ok(hasResolutionSuggestion(resolution, "Checked power connection"));
  assert.equal(
    toggleResolutionSuggestion(resolution, "Checked power connection"),
    "A custom note",
  );
});
