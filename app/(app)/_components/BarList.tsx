export type BarListRow = { label: string; value: number };

export default function BarList({ rows }: { rows: BarListRow[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));

  return (
    <div>
      {rows.map((row) => (
        <div className="detailrow" key={row.label} style={{ display: "grid", gap: 4 }}>
          <span>
            {row.label} <strong style={{ float: "right" }}>{row.value}</strong>
          </span>
          <div style={{ background: "var(--line)", borderRadius: 4, height: 6 }}>
            <div
              style={{
                width: `${(row.value / max) * 100}%`,
                height: 6,
                borderRadius: 4,
                background: "#3195ee",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
