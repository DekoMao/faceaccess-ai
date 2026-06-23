import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2, XCircle, AlertCircle, ClipboardList, Filter,
  RefreshCw, X, User, Cpu, Clock, Zap, Eye, Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Decision config ──────────────────────────────────────────────────────────
const DECISION_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; cls: string }> = {
  autorizado: { icon: CheckCircle2, label: "Autorizado", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  negado:     { icon: XCircle,      label: "Negado",     cls: "bg-red-500/15 text-red-400 border-red-500/30" },
  erro:       { icon: AlertCircle,  label: "Erro",       cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

const emptyFilters = { decision: "all", appUserId: "all", deviceId: "all", from: "", to: "", limit: 100 };

export default function Logs() {
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [applied, setApplied] = useState({ ...emptyFilters });
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data: logs = [], isLoading, refetch } = trpc.access.logs.useQuery({
    decision: applied.decision === "all" ? undefined : applied.decision,
    appUserId: applied.appUserId !== "all" ? Number(applied.appUserId) : undefined,
    deviceId:  applied.deviceId  !== "all" ? Number(applied.deviceId)  : undefined,
    from:  applied.from || undefined,
    to:    applied.to   || undefined,
    limit: applied.limit,
    offset: 0,
  });

  const { data: users = [] }   = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const hasActiveFilters = applied.decision !== "all" || applied.appUserId !== "all" || applied.deviceId !== "all" || !!applied.from || !!applied.to;

  const stats = useMemo(() => ({
    total:      logs.length,
    autorizado: logs.filter((l: any) => l.decision === "autorizado").length,
    negado:     logs.filter((l: any) => l.decision === "negado").length,
    erro:       logs.filter((l: any) => l.decision === "erro").length,
  }), [logs]);

  const getUserName = (id: number | null) => (users as any[]).find((u) => u.id === id)?.name ?? `#${id}`;
  const getDeviceName = (id: number | null) => (devices as any[]).find((d) => d.id === id)?.name ?? `#${id}`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Logs de Acesso</h1>
          <p className="text-sm text-muted-foreground">Histórico completo de tentativas de acesso biométrico</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 self-start sm:self-auto" onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5" /> Atualizar
        </Button>
      </div>

      {/* Stats chips */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="gap-1.5 text-xs"><Activity className="h-3 w-3 text-primary" />{stats.total} registros</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-emerald-400 border-emerald-500/30"><CheckCircle2 className="h-3 w-3" />{stats.autorizado} autorizados</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-red-400 border-red-500/30"><XCircle className="h-3 w-3" />{stats.negado} negados</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-amber-400 border-amber-500/30"><AlertCircle className="h-3 w-3" />{stats.erro} erros</Badge>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Filter className="h-3.5 w-3.5" /> Filtros
        </div>
        <div className="flex flex-wrap gap-3">
          {/* Decision */}
          <Select value={filters.decision} onValueChange={(v) => setFilters({ ...filters, decision: v })}>
            <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Decisão" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="autorizado">Autorizado</SelectItem>
              <SelectItem value="negado">Negado</SelectItem>
              <SelectItem value="erro">Erro</SelectItem>
            </SelectContent>
          </Select>

          {/* User filter */}
          <Select value={filters.appUserId} onValueChange={(v) => setFilters({ ...filters, appUserId: v })}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Usuário" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os usuários</SelectItem>
              {(users as any[]).map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
            </SelectContent>
          </Select>

          {/* Device filter */}
          <Select value={filters.deviceId} onValueChange={(v) => setFilters({ ...filters, deviceId: v })}>
            <SelectTrigger className="w-44 h-8 text-xs"><SelectValue placeholder="Dispositivo" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os dispositivos</SelectItem>
              {(devices as any[]).map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>)}
            </SelectContent>
          </Select>

          {/* Date range */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">De:</span>
            <Input type="datetime-local" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="h-8 text-xs w-44" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Até:</span>
            <Input type="datetime-local" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="h-8 text-xs w-44" />
          </div>

          <div className="flex gap-2 ml-auto">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs text-muted-foreground" onClick={() => { setFilters({ ...emptyFilters }); setApplied({ ...emptyFilters }); }}>
                <X className="h-3 w-3" /> Limpar
              </Button>
            )}
            <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => setApplied({ ...filters })}>
              <Filter className="h-3 w-3" /> Aplicar
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
        ) : logs.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Nenhum log encontrado" description={hasActiveFilters ? "Nenhum registro corresponde aos filtros aplicados." : "Os logs de acesso aparecerão aqui."} className="py-16" />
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
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log: any) => {
                const dc = DECISION_CONFIG[log.decision] ?? DECISION_CONFIG.erro;
                const Icon = dc.icon;
                return (
                  <TableRow key={log.id} className="border-border hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedLog(log)}>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(log.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", dc.cls)}>
                        <Icon className="h-3 w-3" /> {dc.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        {log.appUserId ? getUserName(log.appUserId) : <span className="italic">Desconhecido</span>}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Cpu className="h-3 w-3" />
                        {log.deviceId ? getDeviceName(log.deviceId) : "—"}
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="text-xs font-mono text-muted-foreground">
                        {log.distance != null ? log.distance.toFixed(4) : "—"}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {log.decisionTimeMs != null ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Zap className="h-3 w-3" />{log.decisionTimeMs}ms</span>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setSelectedLog(log); }}>
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Detail Drawer */}
      <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Detalhes do Log #{selectedLog?.id}</SheetTitle>
          </SheetHeader>
          {selectedLog && (() => {
            const dc = DECISION_CONFIG[selectedLog.decision] ?? DECISION_CONFIG.erro;
            const Icon = dc.icon;
            return (
              <div className="mt-4 space-y-4">
                <div className={cn("rounded-lg border p-4 flex items-center gap-3", dc.cls)}>
                  <Icon className={cn("h-6 w-6", dc.cls.split(" ").find((c) => c.startsWith("text-")) ?? "")} />
                  <div>
                    <p className="font-semibold text-sm">{dc.label}</p>
                    <p className="text-xs text-muted-foreground">{selectedLog.reason ?? "—"}</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-3">
                  {[
                    { label: "Data/Hora",  value: new Date(selectedLog.createdAt).toLocaleString("pt-BR") },
                    { label: "Usuário",    value: selectedLog.appUserId ? getUserName(selectedLog.appUserId) : "Desconhecido" },
                    { label: "Dispositivo",value: selectedLog.deviceId ? getDeviceName(selectedLog.deviceId) : "—" },
                    { label: "Distância",  value: selectedLog.distance != null ? selectedLog.distance.toFixed(6) : "—" },
                    { label: "Limiar",     value: selectedLog.threshold != null ? selectedLog.threshold : "—" },
                    { label: "Tempo",      value: selectedLog.decisionTimeMs != null ? `${selectedLog.decisionTimeMs}ms` : "—" },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-medium text-foreground">{String(value)}</span>
                    </div>
                  ))}
                </div>
                {selectedLog.capturedImageUrl && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground">Imagem capturada</p>
                      <img src={selectedLog.capturedImageUrl} alt="Captura" className="w-full rounded-lg border border-border object-cover" />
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
