interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  tone?: "teal" | "amber" | "blue" | "red" | "forward";
}

export function MetricCard({
  label,
  value,
  detail,
  tone = "teal",
}: MetricCardProps) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-top">
        <span>{label}</span>
      </div>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
    </article>
  );
}
