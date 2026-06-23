import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle2, XCircle, AlertCircle,
  Search, Download, Eye, Clock, User, Cpu, Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Decision config ──────────────────────────────────────────────────────────
const DECISION_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; cls: string }> = {
  autorizado: { icon: CheckCircle2, label: "Autorizado", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  negado:     { icon: XCircle,      label: "Negado",     cls: "bg-red-500/15 text-red-400 border-red-500/30" },
  erro:       { icon: AlertCircle,  label: "Erro",       cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

function formatDT(ts: any) {
  const d = new Date(ts);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Logs() {
  const [search, setSearch] = useState("");
  const [decisionFilter, setDecisionFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data: logsRaw = [], isLoading } = trpc.access.logs.useQuery({});
  const { data: users = [] }   = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const getUserName = (id: number | null) => (users as any[]).find((u) => u.id === id)?.name ?? `#${id}`;
  const getDeviceName = (id: number | null) => (devices as any[]).find((d) => d.id === id)?.name ?? `#${id}`;

  const logs = useMemo(() => {
    let f = logsRaw as any[];
    if (decisionFilter !== "all") f = f.filter((l) => l.decision === decisionFilter);
    if (deviceFilter !== "all") f = f.filter((l) => String(l.deviceId) === deviceFilter);
    if (search.trim()) { const q = search.toLowerCase(); f = f.filter((l) => (l.reason ?? "").toLowerCase().includes(q) || String(l.id).includes(q)); }
    return f;
  }, [logsRaw, decisionFilter, deviceFilter, search]);

  function exportCSV() {
    const header = "ID,Data/Hora,Decisão,Usuário,Dispositivo,Motivo,Distância,Modo";
    const rows = logs.map((l: any) => [l.id, formatDT(l.occurredAt), l.decision, l.appUserId ? getUserName(l.appUserId) : "—", l.deviceId ? getDeviceName(l.deviceId) : "—", l.reason ?? "—", l.distance?.toFixed(4) ?? "—", l.isOnline ? "Automático" : "Manual"].join(","));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "logs_acesso.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout>
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Logs de Acesso</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Rastreie todas as tentativas de acesso ao sistema</p>
        </div>
        <Button size="sm" variant="outline" onClick={exportCSV} className="gap-1.5 text-xs shrink-0">
          <Download size={13} /> Exportar CSV
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-xs bg-muted/30 border-border" />
        </div>
        <Select value={decisionFilter} onValueChange={setDecisionFilter}>
          <SelectTrigger className="h-8 w-32 text-xs bg-muted/30 border-border"><SelectValue placeholder="Decisão" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Decisão</SelectItem>
            <SelectItem value="autorizado">Autorizado</SelectItem>
            <SelectItem value="negado">Negado</SelectItem>
            <SelectItem value="erro">Erro</SelectItem>
          </SelectContent>
        </Select>
        <Select value={deviceFilter} onValueChange={setDeviceFilter}>
          <SelectTrigger className="h-8 w-40 text-xs bg-muted/30 border-border"><SelectValue placeholder="Dispositivo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Dispositivo</SelectItem>
            {(devices as any[]).map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {["Data/Hora","Decisão","Usuário","Dispositivo","Motivo","Dist.","Modo",""].map((h) => (
                  <th key={h} className={`text-left px-4 py-2.5 font-semibold text-muted-foreground uppercase tracking-wider text-[10px]${h === "Dist." || h === "" ? " text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-3 rounded bg-muted/50 animate-pulse" /></td>)}</tr>
                ))
              ) : logs.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-muted-foreground text-sm">Nenhum log encontrado</td></tr>
              ) : logs.map((log: any) => {
                const dc = DECISION_CONFIG[log.decision] ?? DECISION_CONFIG.erro;
                const Icon = dc.icon;
                return (
                  <tr key={log.id} className="hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setSelectedLog(log)}>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap font-mono text-[10px]">{formatDT(log.occurredAt)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border", dc.cls)}>
                        <Icon className="h-2.5 w-2.5" /> {dc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground text-xs">{log.appUserId ? getUserName(log.appUserId) : <span className="text-muted-foreground">—</span>}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{log.deviceId ? getDeviceName(log.deviceId) : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[160px] truncate text-xs">{log.reason ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">{log.distance != null ? log.distance.toFixed(2) : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{log.isOnline ? "Automático" : "Manual"}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={(e) => { e.stopPropagation(); setSelectedLog(log); }} className="p-1 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors">
                        <Eye size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {logs.length > 0 && (
          <div className="px-4 py-2.5 border-t border-border text-xs text-muted-foreground">{logs.length} registro{logs.length !== 1 ? "s" : ""}</div>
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
                    { label: "Data/Hora",  value: formatDT(selectedLog.occurredAt) },
                    { label: "Usuário",    value: selectedLog.appUserId ? getUserName(selectedLog.appUserId) : "Desconhecido" },
                    { label: "Dispositivo",value: selectedLog.deviceId ? getDeviceName(selectedLog.deviceId) : "—" },
                    { label: "Distância",  value: selectedLog.distance != null ? selectedLog.distance.toFixed(6) : "—" },
                    { label: "Limiar",     value: selectedLog.threshold != null ? selectedLog.threshold : "—" },
                    { label: "Modo",       value: selectedLog.isOnline ? "Automático" : "Manual" },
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
    </DashboardLayout>
  );
}
