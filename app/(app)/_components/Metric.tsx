import type { ReactNode } from "react";

export default function Metric({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  icon?: string;
}) {
  return (
    <div className="card">
      <div className="metric-label">
        {icon ?? "●"} &nbsp;{label}
      </div>
      <div className="metric">{value}</div>
      <div className="trend">{note}</div>
    </div>
  );
}
