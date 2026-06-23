import { cn } from "@/lib/utils";

const DAYS = [
  { num: 1, label: "Seg" },
  { num: 2, label: "Ter" },
  { num: 3, label: "Qua" },
  { num: 4, label: "Qui" },
  { num: 5, label: "Sex" },
  { num: 6, label: "Sáb" },
  { num: 7, label: "Dom" },
];

interface DaySelectorProps {
  value: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
  className?: string;
}

export function DaySelector({ value, onChange, disabled, className }: DaySelectorProps) {
  const toggle = (day: number) => {
    if (disabled) return;
    if (value.includes(day)) {
      onChange(value.filter((d) => d !== day));
    } else {
      onChange([...value, day].sort((a, b) => a - b));
    }
  };

  return (
    <div className={cn("flex gap-1.5 flex-wrap", className)}>
      {DAYS.map((d) => {
        const selected = value.includes(d.num);
        return (
          <button
            key={d.num}
            type="button"
            onClick={() => toggle(d.num)}
            disabled={disabled}
            aria-pressed={selected}
            aria-label={`Dia ${d.label}`}
            className={cn(
              "h-8 w-10 rounded-md text-xs font-semibold border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-ring",
              selected
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-muted/50 text-muted-foreground border-border hover:border-primary/50 hover:text-foreground",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}

export function formatAllowedDays(days: number[]): string {
  if (!days || days.length === 0) return "Nenhum dia";
  if (days.length === 7) return "Todos os dias";
  const labels = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  // Detectar padrões comuns
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(",") === "1,2,3,4,5") return "Seg a Sex";
  if (sorted.join(",") === "6,7") return "Sáb e Dom";
  if (sorted.join(",") === "1,2,3,4,5,6,7") return "Todos os dias";
  return sorted.map((d) => labels[d % 7] ?? d).join(", ");
}
