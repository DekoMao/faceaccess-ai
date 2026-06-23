import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: { value: number; label: string };
  variant?: "default" | "success" | "danger" | "warning" | "info" | "primary";
  size?: "sm" | "md";
  className?: string;
  onClick?: () => void;
}

const variantStyles: Record<string, { card: string; icon: string; value: string }> = {
  default:  { card: "border-border",                        icon: "text-muted-foreground bg-muted/50",   value: "text-foreground" },
  primary:  { card: "border-blue-500/30 bg-blue-500/5",    icon: "text-blue-400 bg-blue-500/15",        value: "text-blue-300" },
  success:  { card: "border-emerald-500/30 bg-emerald-500/5", icon: "text-emerald-400 bg-emerald-500/15", value: "text-emerald-300" },
  danger:   { card: "border-red-500/30 bg-red-500/5",      icon: "text-red-400 bg-red-500/15",          value: "text-red-300" },
  warning:  { card: "border-amber-500/30 bg-amber-500/5",  icon: "text-amber-400 bg-amber-500/15",      value: "text-amber-300" },
  info:     { card: "border-cyan-500/30 bg-cyan-500/5",    icon: "text-cyan-400 bg-cyan-500/15",        value: "text-cyan-300" },
};

export function MetricCard({
  title, value, subtitle, icon: Icon, trend, variant = "default", size = "md", className, onClick
}: MetricCardProps) {
  const styles = variantStyles[variant];

  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 transition-all duration-150",
        styles.card,
        onClick && "cursor-pointer hover:shadow-md hover:border-opacity-60",
        size === "sm" && "p-3",
        className
      )}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={cn(
            "font-medium text-muted-foreground truncate",
            size === "sm" ? "text-xs" : "text-xs"
          )}>
            {title}
          </p>
          <p className={cn(
            "font-bold tabular-nums mt-1",
            size === "sm" ? "text-xl" : "text-2xl",
            styles.value
          )}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</p>
          )}
          {trend && (
            <p className={cn(
              "text-xs mt-1 font-medium",
              trend.value >= 0 ? "text-emerald-400" : "text-red-400"
            )}>
              {trend.value >= 0 ? "+" : ""}{trend.value}% {trend.label}
            </p>
          )}
        </div>
        {Icon && (
          <div className={cn(
            "flex-shrink-0 rounded-lg flex items-center justify-center",
            size === "sm" ? "h-8 w-8" : "h-10 w-10",
            styles.icon
          )}>
            <Icon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
          </div>
        )}
      </div>
    </div>
  );
}
