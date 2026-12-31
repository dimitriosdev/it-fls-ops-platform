import type { Lang } from "@/src/lib/i18n";

const DONUT_COLORS = [
  "#f4775d",
  "#3195ee",
  "#13b981",
  "#8b5cf6",
  "#f5a524",
  "#14b8c4",
  "#e5484d",
  "#7a8aa0",
  "#a3c93a",
  "#d946a8",
  "#6366f1",
  "#84cc16",
];

export type DonutRow = { label: string; value: number };

export default function Donut({ rows, lang }: { rows: DonutRow[]; lang: Lang }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  let accumulated = 0;
  const stops = rows
    .map((row, index) => {
      const from = (accumulated / total) * 100;
      accumulated += row.value;
      return `${DONUT_COLORS[index % DONUT_COLORS.length]} ${from.toFixed(2)}% ${((accumulated / total) * 100).toFixed(2)}%`;
    })
    .join(", ");

  return (
    <div className="donutwrap">
      <div
        className="donut"
        style={{ background: `conic-gradient(${stops})` }}
        role="img"
        aria-label="Chart"
      >
        <div>
          <strong>{total}</strong>
          <span>{lang === "en" ? "total" : "gesamt"}</span>
        </div>
      </div>
      <ul className="donutlegend">
        {rows.map((row, index) => (
          <li key={row.label}>
            <i style={{ background: DONUT_COLORS[index % DONUT_COLORS.length] }} />
            <span>{row.label}</span>
            <strong>{row.value}</strong>
            <small>{Math.round((row.value / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}
