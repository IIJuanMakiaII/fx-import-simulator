import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Clock3,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type IconName =
  | "activity"
  | "arrowDown"
  | "arrowUp"
  | "check"
  | "chevron"
  | "clock"
  | "shield"
  | "trend"
  | "warning";

interface IconProps {
  name: IconName;
  size?: number;
}

const icons: Record<IconName, LucideIcon> = {
  activity: Activity,
  arrowDown: ArrowDown,
  arrowUp: ArrowUp,
  check: Check,
  chevron: ChevronRight,
  clock: Clock3,
  shield: ShieldCheck,
  trend: TrendingUp,
  warning: AlertTriangle,
};

export function Icon({ name, size = 17 }: IconProps) {
  const LucideIcon = icons[name];
  return <LucideIcon aria-hidden="true" size={size} strokeWidth={1.7} />;
}
