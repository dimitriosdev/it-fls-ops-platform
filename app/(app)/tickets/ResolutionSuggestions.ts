import deviceSolutions from "@/src/data/device-solutions.json";

export const RESOLUTION_MAX_LENGTH = 700;

function isSuggestionLine(line: string, suggestion: string): boolean {
  const text = line.trim();
  return text === suggestion || text === `- ${suggestion}`;
}

export function hasResolutionSuggestion(resolution: string, suggestion: string): boolean {
  return resolution.split("\n").some((line) => isSuggestionLine(line, suggestion));
}

export function toggleResolutionSuggestion(
  resolution: string,
  suggestion: string,
): string {
  if (hasResolutionSuggestion(resolution, suggestion)) {
    return resolution
      .split("\n")
      .filter((line) => !isSuggestionLine(line, suggestion))
      .join("\n");
  }
  const separator = resolution && !resolution.endsWith("\n") ? "\n" : "";
  return `${resolution}${separator}- ${suggestion}`;
}

export function resolutionSuggestions(category: string, description: string): string[] {
  const devices: Record<string, Record<string, string[]>> = deviceSolutions.IT_Devices;
  const deviceName = Object.keys(devices).find(
    (name) => name.toLowerCase() === category.trim().toLowerCase(),
  );
  const problems = devices[deviceName ?? "Other"];
  const text = description.trim().toLowerCase();
  const problem = Object.keys(problems)
    .sort((a, b) => b.length - a.length)
    .find((name) => {
      const normalized = name.toLowerCase();
      return (
        text.startsWith(normalized) &&
        (text.length === normalized.length ||
          /[\s:;,.!?—–-]/.test(text[normalized.length]))
      );
    });

  return problems[problem ?? "Other"] ?? [];
}
