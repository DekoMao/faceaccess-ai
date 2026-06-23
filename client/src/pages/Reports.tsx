import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import {
  FileText, Download, Filter, CheckCircle2, XCircle, AlertCircle,
  Calendar, User, Cpu, Clock, Zap, BarChart3, RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Preset periods ───────────────────────────────────────────────────────────
const PRESETS = [
  { label: "Hoje",       getDates: () => { const s = new Date(); s.setHours(0,0,0,0); return { from: s.toISOString().slice(0,16), to: "" }; } },
  { label: "7 dias",     getDates: () => { const s = new Date(); s.setDate(s.getDate()-7); return { from: s.toISOString().slice(0,16), to: "" }; } },
  { label: "30 dias",    getDates: () => { const s = new Date(); s.setDate(s.getDate()-30); return { from: s.toISOString().slice(0,16), to: "" }; } },
  { label: "Este mês",   getDates: () => { const s = new Date(); s.setDate(1); s.setHours(0,0,0,0); return { from: s.toISOString().slice(0,16), to: "" }; } },
  { label: "Personalizado", getDates: () => ({ from: "", to: "" }) },
];

const DECISION_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; cls: string }> = {
  autorizado: { icon: CheckCircle2, label: "Autorizado", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  negado:     { icon: XCircle,      label: "Negado",     cls: "bg-red-500/15 text-red-400 border-red-500/30" },
  erro:       { icon: AlertCircle,  label: "Erro",       cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

const emptyFilters = { decision: "all", appUserId: "all", deviceId: "all", from: "", to: "" };

export default function Reports() {
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [applied, setApplied] = useState({ ...emptyFilters });
  const [activePreset, setActivePreset] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const { data: users = [] }   = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const { data: logs = [], isLoading, refetch } = trpc.reports.accessLogs.useQuery({
    decision:  applied.decision  === "all" ? undefined : applied.decision,
    appUserId: applied.appUserId !== "all" ? Number(applied.appUserId) : undefined,
    deviceId:  applied.deviceId  !== "all" ? Number(applied.deviceId)  : undefined,
    from:  applied.from || undefined,
    to:    applied.to   || undefined,
    limit: 500, offset: 0,
  });

  const { refetch: fetchCsv } = trpc.reports.exportCsv.useQuery(
    { decision: applied.decision === "all" ? undefined : applied.decision, from: applied.from || undefined, to: applied.to || undefined },
    { enabled: false }
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await fetchCsv();
      if (!result.data?.csv) { toast.error("Nenhum dado para exportar"); return; }
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `faceaccess_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`${result.data.count} registros exportados`);
    } finally { setExporting(false); }
  };

  const applyPreset = (i: number) => {
    setActivePreset(i);
    const dates = PRESETS[i].getDates();
    setFilters((f) => ({ ...f, ...dates }));
    if (i < PRESETS.length - 1) setApplied((a) => ({ ...a, ...dates }));
  };

  const getUserName = (id: number | null) => (users as any[]).find((u) => u.id === id)?.name ?? (id ? `#${id}` : "—");
  const getDeviceName = (id: number | null) => (devices as any[]).find((d) => d.id === id)?.name ?? (id ? `#${id}` : "—");

  const stats = useMemo(() => ({
    total:      logs.length,
    autorizado: logs.filter((l: any) => l.decision === "autorizado").length,
    negado:     logs.filter((l: any) => l.decision === "negado").length,
    erro:       logs.filter((l: any) => l.decision === "erro").length,
    authRate:   logs.length > 0 ? Math.round((logs.filter((l: any) => l.decision === "autorizado").length / logs.length) * 100) : 0,
  }), [logs]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Relatórios</h1>
          <p className="text-sm text-muted-foreground">Exportação e análise de logs de acesso biométrico</p>
        </div>
        <Button onClick={handleExport} disabled={exporting || logs.length === 0} className="gap-2 self-start sm:self-auto">
          {exporting ? (
            <><RefreshCw className="h-4 w-4 animate-spin" /> Exportando...</>
          ) : (
            <><Download className="h-4 w-4" /> Exportar CSV</>
          )}
        </Button>
      </div>

      {/* Period Presets */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Período</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <button key={i} onClick={() => applyPreset(i)} className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
              activePreset === i
                ? "bg-primary border-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground bg-card"
            )}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Filter className="h-3.5 w-3.5" /> Filtros avançados
        </div>
        <div className="flex flex-wrap gap-3">
          <Select value={filters.decision} onValueChange={(v) => setFilters({ ...filters, decision: v })}>
            <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Decisão" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as decisões</SelectItem>
              <SelectItem value="autorizado">Autorizado</SelectItem>
              <SelectItem value="negado">Negado</SelectItem>
              <SelectItem value="erro">Erro</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filters.appUserId} onValueChange={(v) => setFilters({ ...filters, appUserId: v })}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Usuário" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os usuários</SelectItem>
              {(users as any[]).map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filters.deviceId} onValueChange={(v) => setFilters({ ...filters, deviceId: v })}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Dispositivo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os dispositivos</SelectItem>
              {(devices as any[]).map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>

          {activePreset === PRESETS.length - 1 && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">De:</span>
                <Input type="datetime-local" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="h-8 text-xs w-44" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Até:</span>
                <Input type="datetime-local" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="h-8 text-xs w-44" />
              </div>
            </>
          )}

          <Button size="sm" className="h-8 gap-1 text-xs ml-auto" onClick={() => setApplied({ ...filters })}>
            <Filter className="h-3 w-3" /> Aplicar filtros
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      {!isLoading && logs.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total",         value: stats.total,      cls: "text-foreground",    icon: BarChart3 },
            { label: "Autorizados",   value: stats.autorizado, cls: "text-emerald-400",   icon: CheckCircle2 },
            { label: "Negados",       value: stats.negado,     cls: "text-red-400",       icon: XCircle },
            { label: "Erros",         value: stats.erro,       cls: "text-amber-400",     icon: AlertCircle },
            { label: "Taxa de auth.", value: `${stats.authRate}%`, cls: "text-primary",   icon: Zap },
          ].map(({ label, value, cls, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4 text-center">
              <Icon className={cn("h-4 w-4 mx-auto mb-1", cls)} />
              <p className={cn("text-xl font-bold", cls)}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Preview Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Preview dos dados</h2>
          {logs.length > 0 && (
            <Badge variant="outline" className="text-xs">{logs.length} registros</Badge>
          )}
        </div>

        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
        ) : logs.length === 0 ? (
          <EmptyState icon={FileText} title="Nenhum dado encontrado" description="Ajuste os filtros ou o período para visualizar os dados." className="py-16" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs font-semibold text-muted-foreground">Data/Hora</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Decisão</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden sm:table-cell">Usuário</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden md:table-cell">Dispositivo</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden lg:table-cell">Distância</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden lg:table-cell">Tempo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.slice(0, 50).map((log: any) => {
                const dc = DECISION_CONFIG[log.decision] ?? DECISION_CONFIG.erro;
                const Icon = dc.icon;
                return (
                  <TableRow key={log.id} className="border-border hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(log.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", dc.cls)}>
                        <Icon className="h-3 w-3" /> {dc.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <User className="h-3 w-3" /> {getUserName(log.appUserId)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Cpu className="h-3 w-3" /> {getDeviceName(log.deviceId)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="text-xs font-mono text-muted-foreground">{log.distance != null ? log.distance.toFixed(4) : "—"}</span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {log.decisionTimeMs != null ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Zap className="h-3 w-3" />{log.decisionTimeMs}ms</span>
                      ) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {logs.length > 50 && (
          <div className="p-3 border-t border-border text-center">
            <p className="text-xs text-muted-foreground">Exibindo 50 de {logs.length} registros. Exporte o CSV para ver todos.</p>
          </div>
        )}
      </div>
    </div>
  );
}
