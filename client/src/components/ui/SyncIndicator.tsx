import { cn } from "@/lib/utils";
import { RefreshCw, WifiOff } from "lucide-react";

interface SyncIndicatorProps {
  lastSyncAt: Date | string | null | undefined;
  className?: string;
}

function formatRelative(date: Date | string | null | undefined): string {
  if (!date) return "Nunca sincronizado";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "Nunca sincronizado";
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  return `há ${days} dias`;
}

export function SyncIndicator({ lastSyncAt, className }: SyncIndicatorProps) {
  const label = formatRelative(lastSyncAt);
  const isNever = !lastSyncAt;
  const isOld = lastSyncAt && (Date.now() - new Date(lastSyncAt).getTime()) > 3600000; // > 1h

  return (
    <span className={cn(
      "inline-flex items-center gap-1 text-xs",
      isNever ? "text-red-400" : isOld ? "text-amber-400" : "text-emerald-400",
      className
    )}>
      {isNever
        ? <WifiOff className="h-3 w-3" />
        : <RefreshCw className="h-3 w-3" />
      }
      {label}
    </span>
  );
}
