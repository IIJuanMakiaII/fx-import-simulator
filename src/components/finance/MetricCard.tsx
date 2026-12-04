import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  tone?: "teal" | "amber" | "blue" | "red" | "forward";
  labelTooltip?: string;
  status?: string;
  statusTone?: "positive" | "caution" | "negative";
}

export function MetricCard({
  label,
  value,
  detail,
  tone = "teal",
  labelTooltip,
  status,
  statusTone = "positive",
}: MetricCardProps) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-top">
        <span>{label}</span>
        {labelTooltip && (
          <Tooltip>
            <TooltipTrigger
              type="button"
              className="metric-info"
              aria-label={`Información: ${label}`}
            >
              <Info aria-hidden="true" size={14} />
            </TooltipTrigger>
            <TooltipContent className="metric-tooltip">
              {labelTooltip}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      <strong className="metric-value tabular-nums">{value}</strong>
      <span className="metric-detail">{detail}</span>
      {status && (
        <Badge
          variant="outline"
          className={`metric-status metric-status-${statusTone}`}
        >
          {status}
        </Badge>
      )}
    </article>
  );
}
