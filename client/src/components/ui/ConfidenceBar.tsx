import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  distance: number;
  threshold: number;
  className?: string;
}

export function ConfidenceBar({ distance, threshold, className }: ConfidenceBarProps) {
  // distance 0 = idêntico, 2 = oposto. Threshold típico 0.40
  const confidence = Math.max(0, Math.min(100, (1 - distance / 2) * 100));
  const isAuthorized = distance <= threshold;
  const pct = Math.round(confidence);

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Confiança biométrica</span>
        <span className={cn("font-bold tabular-nums", isAuthorized ? "text-emerald-400" : "text-red-400")}>
          {pct}%
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700 ease-out",
            isAuthorized ? "bg-emerald-500" : "bg-red-500"
          )}
          style={{ width: `${pct}%` }}
        />
        {/* Linha de threshold */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-amber-400/80"
          style={{ left: `${(1 - threshold / 2) * 100}%` }}
          title={`Threshold: ${(threshold * 100).toFixed(0)}%`}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Distância: <span className="font-mono">{distance.toFixed(4)}</span></span>
        <span>Threshold: <span className="font-mono">{threshold.toFixed(2)}</span></span>
      </div>
    </div>
  );
}
