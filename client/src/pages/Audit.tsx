import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  Search, Copy, CheckCircle2, AlertTriangle, Info,
  UserPlus, Fingerprint, LogIn, Trash2, FileText, Wifi, Edit2
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Action type config ───────────────────────────────────────────────────────
type ActionCfg = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCls: string;
  dotCls: string;
};

const ACTION_CONFIG: Record<string, ActionCfg> = {
  create:         { label: "Criação",       icon: UserPlus,    badgeCls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", dotCls: "bg-emerald-400" },
  update:         { label: "Atualização",   icon: Edit2,       badgeCls: "bg-blue-500/15 text-blue-400 border-blue-500/30",          dotCls: "bg-blue-400" },
  delete:         { label: "Exclusão",      icon: Trash2,      badgeCls: "bg-red-500/15 text-red-400 border-red-500/30",             dotCls: "bg-red-400" },
  login:          { label: "Login/Logout",  icon: LogIn,       badgeCls: "bg-slate-500/15 text-slate-400 border-slate-500/30",       dotCls: "bg-slate-400" },
  biometric:      { label: "Ação Sensível", icon: Fingerprint, badgeCls: "bg-amber-500/15 text-amber-400 border-amber-500/30",       dotCls: "bg-amber-400" },
  export:         { label: "Ação Sensível", icon: FileText,    badgeCls: "bg-amber-500/15 text-amber-400 border-amber-500/30",       dotCls: "bg-amber-400" },
  device_offline: { label: "Atualização",   icon: Wifi,        badgeCls: "bg-slate-500/15 text-slate-400 border-slate-500/30",       dotCls: "bg-slate-400" },
};

const DEFAULT_CFG: ActionCfg = {
  label: "Ação",
  icon: Info,
  badgeCls: "bg-muted/30 text-muted-foreground border-border",
  dotCls: "bg-muted-foreground",
};

function formatDT(ts: any) {
  const d = new Date(ts);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function formatTime(ts: any) {
  return new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
function formatDate(ts: any) {
  return new Date(ts).toLocaleDateString("pt-BR");
}

export default function AuditPage() {
  const [search, setSearch]         = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [copied, setCopied]         = useState<number | null>(null);

  // Use reports.auditLogs which exists in the router
  const { data: logsRaw = [], isLoading } = trpc.reports.auditLogs.useQuery({ limit: 200 });

  const logs = useMemo(() => {
    let f = logsRaw as any[];
    if (typeFilter !== "all") f = f.filter((l) => (l.action ?? l.actionType) === typeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      f = f.filter((l) =>
        (l.description ?? "").toLowerCase().includes(q) ||
        (l.details ?? "").toLowerCase().includes(q) ||
        (l.performedByName ?? "").toLowerCase().includes(q) ||
        (l.entityType ?? "").toLowerCase().includes(q)
      );
    }
    return f;
  }, [logsRaw, typeFilter, search]);

  function copyJSON(log: any) {
    navigator.clipboard.writeText(JSON.stringify(log, null, 2));
    setCopied(log.id);
    setTimeout(() => setCopied(null), 1500);
  }

  const actionTypes = useMemo(() => {
    const types = new Set((logsRaw as any[]).map((l) => l.action ?? l.actionType).filter(Boolean));
    return Array.from(types) as string[];
  }, [logsRaw]);

  return (
    <DashboardLayout>
      <div className="p-5 space-y-4">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">Auditoria</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Rastreabilidade completa de ações administrativas</p>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-muted/30 border-border"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-8 w-40 text-xs bg-muted/30 border-border">
              <SelectValue placeholder="Tipo de ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tipo de ação</SelectItem>
              {actionTypes.map((t) => (
                <SelectItem key={t} value={t}>{ACTION_CONFIG[t]?.label ?? t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Timeline */}
        <div className="space-y-0">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-4 pb-6">
                <div className="flex flex-col items-center pt-1 shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-muted/50 animate-pulse" />
                  <div className="w-px flex-1 bg-border mt-1 min-h-[32px]" />
                </div>
                <div className="flex-1 pb-2 space-y-2">
                  <div className="h-4 w-48 rounded bg-muted/50 animate-pulse" />
                  <div className="h-3 w-64 rounded bg-muted/40 animate-pulse" />
                </div>
              </div>
            ))
          ) : logs.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              Nenhum registro de auditoria encontrado
            </div>
          ) : (
            logs.map((log: any, idx: number) => {
              const actionKey = log.action ?? log.actionType ?? "";
              const cfg = ACTION_CONFIG[actionKey] ?? DEFAULT_CFG;
              const Icon = cfg.icon;
              const isLast = idx === logs.length - 1;

              return (
                <div key={log.id} className="flex gap-4">
                  {/* Spine */}
                  <div className="flex flex-col items-center pt-1 shrink-0">
                    <div className={cn("w-2.5 h-2.5 rounded-full ring-2 ring-background", cfg.dotCls)} />
                    {!isLast && <div className="w-px flex-1 bg-border mt-1 min-h-[36px]" />}
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border", cfg.badgeCls)}>
                          <Icon className="h-2.5 w-2.5" /> {cfg.label}
                        </span>
                        <span className="text-sm font-semibold text-foreground">
                          {log.description?.split("—")[0]?.trim() ?? log.details ?? actionKey}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">
                          {formatDate(log.occurredAt)} {formatTime(log.occurredAt)}
                        </span>
                        <button
                          onClick={() => copyJSON(log)}
                          className="p-1 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {copied === log.id
                            ? <CheckCircle2 size={12} className="text-emerald-400" />
                            : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    {/* Sub-description */}
                    {log.details && (
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{log.details}</p>
                    )}

                    {/* Meta chips */}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {log.performedByName && (
                        <span className="text-[10px] text-muted-foreground bg-muted/30 px-2 py-0.5 rounded">
                          {log.performedByName}
                        </span>
                      )}
                      {log.entityType && (
                        <span className="text-[10px] text-muted-foreground bg-muted/30 px-2 py-0.5 rounded">
                          {log.entityType}
                        </span>
                      )}
                      {log.entityId && (
                        <span className="text-[10px] text-muted-foreground font-mono">#{log.entityId}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Detail Sheet */}
        <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
          <SheetContent className="w-full sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Detalhe de Auditoria #{selectedLog?.id}</SheetTitle>
            </SheetHeader>
            {selectedLog && (() => {
              const actionKey = selectedLog.action ?? selectedLog.actionType ?? "";
              const cfg = ACTION_CONFIG[actionKey] ?? DEFAULT_CFG;
              const Icon = cfg.icon;
              return (
                <div className="mt-4 space-y-4">
                  <div className={cn("rounded-lg border p-4 flex items-center gap-3", cfg.badgeCls)}>
                    <Icon className="h-5 w-5" />
                    <div>
                      <p className="font-semibold text-sm">{cfg.label}</p>
                      <p className="text-xs text-muted-foreground">{selectedLog.description ?? selectedLog.details}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-3">
                    {[
                      { label: "Data/Hora",     value: formatDT(selectedLog.occurredAt) },
                      { label: "Realizado por", value: selectedLog.performedByName ?? "—" },
                      { label: "Entidade",      value: selectedLog.entityType ?? "—" },
                      { label: "ID Entidade",   value: selectedLog.entityId ? `#${selectedLog.entityId}` : "—" },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-medium text-foreground">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                  {selectedLog.details && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-2">Detalhes</p>
                        <div className="rounded-lg bg-muted/30 border border-border p-3">
                          <p className="text-[10px] text-foreground font-mono break-all">{selectedLog.details}</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}
          </SheetContent>
        </Sheet>
      </div>
    </DashboardLayout>
  );
}
