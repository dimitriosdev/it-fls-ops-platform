import workplaceData from "@/src/data/workplaces.json";

export type WorkplaceHierarchy = Record<string, Record<string, Record<string, string[]>>>;

export const workplaceHierarchy: WorkplaceHierarchy = workplaceData;

export function resolveWorkplacePath(selection: {
  location: string;
  department: string;
  group: string;
  workplace: string;
}): string | null {
  const location = Object.entries(workplaceHierarchy).find(
    ([name]) => name === selection.location,
  );
  if (!location) return null;

  const department = Object.entries(location[1]).find(
    ([name]) => name === selection.department,
  );
  if (!department) return null;

  const group = Object.entries(department[1]).find(([name]) => name === selection.group);
  if (!group || !group[1].includes(selection.workplace)) return null;

  return [
    selection.location,
    selection.department,
    selection.group,
    selection.workplace,
  ].join(" / ");
}
