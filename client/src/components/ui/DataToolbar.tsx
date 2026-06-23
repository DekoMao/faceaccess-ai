import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";
import { Input } from "./input";
import { Button } from "./button";
import type { ReactNode } from "react";

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

export function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/30 text-primary px-2 py-0.5 text-xs font-medium">
      {label}
      <button
        onClick={onRemove}
        className="ml-0.5 rounded-full hover:bg-primary/20 p-0.5 transition-colors"
        aria-label={`Remover filtro: ${label}`}
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  );
}

interface DataToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  activeFilters?: { label: string; onRemove: () => void }[];
  onClearFilters?: () => void;
  className?: string;
}

export function DataToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  filters,
  actions,
  activeFilters,
  onClearFilters,
  className,
}: DataToolbarProps) {
  const hasActiveFilters = activeFilters && activeFilters.length > 0;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange !== undefined && (
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-sm bg-muted/50"
            />
            {searchValue && (
              <button
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        {filters}
        <div className="flex-1" />
        {actions}
      </div>
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Filtros ativos:</span>
          {activeFilters!.map((f, i) => (
            <FilterChip key={i} label={f.label} onRemove={f.onRemove} />
          ))}
          {onClearFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Limpar todos
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
