import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  ShieldCheck, Search, RefreshCw, Eye, Clock, User,
  Plus, Edit2, Trash2, LogIn, LogOut, AlertTriangle, Info, Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Action config ────────────────────────────────────────────────────────────
const ACTION_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; cls: string; severity: "info" | "warning" | "danger" | "success" }> = {
  create:  { icon: Plus,          label: "Criação",    cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",  severity: "success" },
  update:  { icon: Edit2,         label: "Edição",     cls: "bg-blue-500/15 text-blue-400 border-blue-500/30",           severity: "info" },
  delete:  { icon: Trash2,        label: "Exclusão",   cls: "bg-red-500/15 text-red-400 border-red-500/30",              severity: "danger" },
  login:   { icon: LogIn,         label: "Login",      cls: "bg-purple-500/15 text-purple-400 border-purple-500/30",     severity: "info" },
  logout:  { icon: LogOut,        label: "Logout",     cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",        severity: "warning" },
  verify:  { icon: ShieldCheck,   label: "Verificação",cls: "bg-primary/15 text-primary border-primary/30",              severity: "info" },
  sync:    { icon: RefreshCw,     label: "Sync",       cls: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",           severity: "info" },
};

const SEVERITY_ICONS = {
  success: CheckCircle2,
  info:    Info,
  warning: AlertTriangle,
  danger:  AlertTriangle,
};

// ─── Inline import for missing icons ─────────────────────────────────────────
import { CheckCircle2 } from "lucide-react";

const ENTITY_LABELS: Record<string, string> = {
  user: "Usuário", face: "Face", device: "Dispositivo",
  permission: "Permissão", access_log: "Log de Acesso", auth: "Autenticação",
};

export default function AuditPage() {
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data: logs = [], isLoading, refetch } = trpc.reports.auditLogs.useQuery({ limit: 500 });

  const filtered = useMemo(() => logs.filter((l: any) => {
    const matchSearch = !search ||
      (l.entityType ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (l.performedByName ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (l.action ?? "").toLowerCase().includes(search.toLowerCase());
    const matchAction = actionFilter === "all" || l.action === actionFilter;
    return matchSearch && matchAction;
  }), [logs, search, actionFilter]);

  const stats = useMemo(() => ({
    total:   logs.length,
    create:  logs.filter((l: any) => l.action === "create").length,
    update:  logs.filter((l: any) => l.action === "update").length,
    delete:  logs.filter((l: any) => l.action === "delete").length,
  }), [logs]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Auditoria</h1>
          <p className="text-sm text-muted-foreground">Registro completo de todas as ações administrativas</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 self-start sm:self-auto" onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar
        </Button>
      </div>

      {/* Stats chips */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="gap-1.5 text-xs"><Shield className="h-3 w-3 text-primary" />{stats.total} eventos</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-emerald-400 border-emerald-500/30"><Plus className="h-3 w-3" />{stats.create} criações</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-blue-400 border-blue-500/30"><Edit2 className="h-3 w-3" />{stats.update} edições</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-red-400 border-red-500/30"><Trash2 className="h-3 w-3" />{stats.delete} exclusões</Badge>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por ação, entidade ou usuário..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="Tipo de ação" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as ações</SelectItem>
            {Object.entries(ACTION_CONFIG).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Timeline / Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="Nenhum evento de auditoria" description={search ? `Nenhum resultado para "${search}".` : "Ações administrativas serão registradas aqui."} className="py-16" />
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((l: any, i: number) => {
              const ac = ACTION_CONFIG[l.action] ?? { icon: Info, label: l.action, cls: "bg-muted text-muted-foreground border-border", severity: "info" as const };
              const Icon = ac.icon;
              const isFirst = i === 0;
              const prevDate = i > 0 ? new Date(filtered[i - 1].occurredAt).toDateString() : null;
              const currDate = new Date(l.occurredAt).toDateString();
              const showDateSep = isFirst || prevDate !== currDate;

              return (
                <div key={l.id}>
                  {showDateSep && (
                    <div className="flex items-center gap-3 px-4 py-2 bg-muted/20">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs font-semibold text-muted-foreground">
                        {new Date(l.occurredAt).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
                      </span>
                    </div>
                  )}
                  <div
                    className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => setSelectedLog(l)}
                  >
                    {/* Icon */}
                    <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 border", ac.cls)}>
                      <Icon className="h-4 w-4" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full border", ac.cls)}>
                          {ac.label}
                        </span>
                        <span className="text-sm text-foreground font-medium">
                          {ENTITY_LABELS[l.entityType] ?? l.entityType}
                          {l.entityId ? <span className="text-muted-foreground font-mono ml-1">#{l.entityId}</span> : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        {l.performedByName && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <User className="h-3 w-3" /> {l.performedByName}
                          </span>
                        )}
                        {l.details && (
                          <span className="text-xs text-muted-foreground truncate max-w-xs">{l.details}</span>
                        )}
                      </div>
                    </div>

                    {/* Time */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs text-muted-foreground hidden sm:block">
                        {new Date(l.occurredAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Evento de Auditoria #{selectedLog?.id}</SheetTitle>
          </SheetHeader>
          {selectedLog && (() => {
            const ac = ACTION_CONFIG[selectedLog.action] ?? { icon: Info, label: selectedLog.action, cls: "bg-muted text-muted-foreground border-border", severity: "info" as const };
            const Icon = ac.icon;
            return (
              <div className="mt-4 space-y-4">
                <div className={cn("rounded-lg border p-4 flex items-center gap-3", ac.cls)}>
                  <Icon className="h-6 w-6" />
                  <div>
                    <p className="font-semibold text-sm">{ac.label}</p>
                    <p className="text-xs text-muted-foreground">{ENTITY_LABELS[selectedLog.entityType] ?? selectedLog.entityType}</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  {[
                    { label: "Data/Hora",    value: new Date(selectedLog.occurredAt).toLocaleString("pt-BR") },
                    { label: "Ação",         value: ac.label },
                    { label: "Entidade",     value: ENTITY_LABELS[selectedLog.entityType] ?? selectedLog.entityType },
                    { label: "ID Entidade",  value: selectedLog.entityId ?? "—" },
                    { label: "Executado por",value: selectedLog.performedByName ?? "sistema" },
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
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground">Detalhes</p>
                      <div className="rounded-lg bg-muted/50 border border-border p-3">
                        <p className="text-xs text-foreground font-mono break-all">{selectedLog.details}</p>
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
  );
}
