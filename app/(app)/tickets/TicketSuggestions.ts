import deviceRecommendations from "@/src/data/device-recommendations.json";
import type { WorkplaceHierarchy } from "@/src/lib/workplaces";

export type WorkplaceSuggestion = {
  location: string;
  department: string;
  group: string;
  workplace: string;
  path: string;
};

export function workplaceSuggestions(
  hierarchy: WorkplaceHierarchy,
): WorkplaceSuggestion[] {
  const seen = new Set<string>();
  const suggestions: WorkplaceSuggestion[] = [];
  for (const [location, departments] of Object.entries(hierarchy)) {
    for (const [department, groups] of Object.entries(departments)) {
      for (const [group, workplaces] of Object.entries(groups)) {
        for (const workplace of workplaces) {
          const path = [location, department, group, workplace].join(" / ");
          if (seen.has(path)) continue;
          seen.add(path);
          suggestions.push({ location, department, group, workplace, path });
        }
      }
    }
  }
  return suggestions;
}

export function matchingWorkplaces(suggestions: WorkplaceSuggestion[], query: string) {
  const parts = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  return suggestions
    .filter((suggestion) => {
      const text = [
        suggestion.workplace,
        suggestion.group,
        suggestion.department,
        suggestion.location,
      ]
        .join(" ")
        .toLowerCase();
      return parts.every((part) => text.includes(part));
    })
    .sort((a, b) => {
      const aMatch = parts.every((part) => a.workplace.toLowerCase().includes(part));
      const bMatch = parts.every((part) => b.workplace.toLowerCase().includes(part));
      return Number(bMatch) - Number(aMatch);
    })
    .slice(0, 8);
}

export function matchingCategories(categories: string[], query: string) {
  const parts = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  return categories
    .filter((category) => parts.every((part) => category.toLowerCase().includes(part)))
    .sort((a, b) => {
      const aStarts = a.toLowerCase().startsWith(parts[0]);
      const bStarts = b.toLowerCase().startsWith(parts[0]);
      if (aStarts !== bStarts) return Number(bStarts) - Number(aStarts);
      return a.localeCompare(b);
    })
    .slice(0, 8);
}

export function categoryForQuery(
  categories: string[],
  query: string,
  selected: string | null,
  matches = matchingCategories(categories, query),
) {
  const exact = categories.find(
    (category) => category.toLowerCase() === query.trim().toLowerCase(),
  );
  return (
    selected ??
    exact ??
    (matches.length > 0
      ? null
      : (categories.find((category) => category.toLowerCase() === "other") ?? "Other"))
  );
}

export function problemRecommendations(category: string | null): string[] {
  const byDevice: Record<string, string[]> = deviceRecommendations.IT_Devices;
  const fallback = byDevice.Other ?? [];
  return category && Array.isArray(byDevice[category]) ? byDevice[category] : fallback;
}
