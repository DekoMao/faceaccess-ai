import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { CheckCircle2, XCircle, AlertCircle, Activity, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const PRESETS = [
  { label: "Hoje",      days: 0 },
  { label: "7 dias",    days: 7 },
  { label: "30 dias",   days: 30 },
  { label: "Mês atual", days: -1 },
];

const DECISION_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; cls: string }> = {
  autorizado: { icon: CheckCircle2, label: "Autorizado", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  negado:     { icon: XCircle,      label: "Negado",     cls: "bg-red-500/15 text-red-400 border-red-500/30" },
  erro:       { icon: AlertCircle,  label: "Erro",       cls: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

const DOW = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

function formatDT(ts: any) {
  const d = new Date(ts);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Reports() {
  const [activePreset, setActivePreset] = useState(1); // 7 dias default

  const fromDate = useMemo(() => {
    const p = PRESETS[activePreset];
    if (!p) return undefined;
    if (p.days === -1) { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d.toISOString(); }
    if (p.days === 0) { const d = new Date(); d.setHours(0,0,0,0); return d.toISOString(); }
    const d = new Date(); d.setDate(d.getDate() - p.days); return d.toISOString();
  }, [activePreset]);

  const { data: logs = [], isLoading } = trpc.reports.accessLogs.useQuery({ from: fromDate, limit: 2000, offset: 0 });

  const { data: users = [] }   = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const getUserName  = (id: number | null) => (users   as any[]).find((u) => u.id === id)?.name ?? "—";
  const getDeviceName = (id: number | null) => (devices as any[]).find((d) => d.id === id)?.name ?? "—";

  const stats = useMemo(() => {
    const total      = (logs as any[]).length;
    const autorizado = (logs as any[]).filter((l) => l.decision === "autorizado").length;
    const negado     = (logs as any[]).filter((l) => l.decision === "negado").length;
    const erro       = (logs as any[]).filter((l) => l.decision === "erro").length;
    return { total, autorizado, negado, erro };
  }, [logs]);

  const dowData = useMemo(() => {
    const counts = Array(7).fill(0);
    (logs as any[]).forEach((l) => { const d = new Date(l.occurredAt); counts[d.getDay()]++; });
    return DOW.map((name, i) => ({ name, total: counts[i] }));
  }, [logs]);

  function exportCSV() {
    if ((logs as any[]).length === 0) { toast.error("Nenhum dado para exportar"); return; }
    const header = "ID,Data/Hora,Decisão,Usuário,Dispositivo,Motivo,Distância";
    const rows = (logs as any[]).map((l) => [l.id, formatDT(l.occurredAt), l.decision, l.appUserId ? getUserName(l.appUserId) : "—", l.deviceId ? getDeviceName(l.deviceId) : "—", l.reason ?? "—", l.distance?.toFixed(4) ?? "—"].join(","));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `relatorio_acesso_${PRESETS[activePreset]?.label ?? "custom"}.csv`; a.click(); URL.revokeObjectURL(url);
    toast.success(`${(logs as any[]).length} registros exportados`);
  }

  const previewLogs = useMemo(() => (logs as any[]).slice(0, 10), [logs]);

  return (
    <DashboardLayout>
    <div className="p-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Relatórios</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Análise e exportação de dados de acesso</p>
        </div>
        <Button size="sm" onClick={exportCSV} disabled={isLoading || (logs as any[]).length === 0}
          className="gap-1.5 text-xs shrink-0 bg-primary hover:bg-primary/90">
          <Download size={13} /> Exportar {(logs as any[]).length > 0 ? `${(logs as any[]).length.toLocaleString("pt-BR")} registros` : ""}
        </Button>
      </div>

      {/* Period presets */}
      <div className="flex items-center gap-1">
        <span className="text-xs text-muted-foreground mr-2">Período</span>
        {PRESETS.map((p, i) => (
          <button key={p.label} onClick={() => setActivePreset(i)}
            className={cn("px-3 py-1 rounded text-xs font-medium transition-colors",
              activePreset === i ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/50")}>
            {p.label}
          </button>
        ))}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total no Período", value: stats.total.toLocaleString("pt-BR"), icon: Activity, color: "text-primary", sub: "" },
          { label: "Autorizados",      value: stats.autorizado.toLocaleString("pt-BR"), icon: CheckCircle2, color: "text-emerald-400", sub: stats.total > 0 ? `${((stats.autorizado/stats.total)*100).toFixed(1)}%` : "0%" },
          { label: "Negados",          value: stats.negado.toLocaleString("pt-BR"),     icon: XCircle,      color: "text-red-400",     sub: stats.total > 0 ? `${((stats.negado/stats.total)*100).toFixed(1)}%` : "0%" },
          { label: "Erros",            value: stats.erro.toLocaleString("pt-BR"),       icon: AlertCircle,  color: "text-amber-400",   sub: stats.total > 0 ? `${((stats.erro/stats.total)*100).toFixed(1)}%` : "0%" },
        ].map(({ label, value, icon: Icon, color, sub }) => (
          <div key={label} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
              <Icon size={14} className={color} />
            </div>
            <p className="text-2xl font-bold text-foreground">{isLoading ? "—" : value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Acessos por Dia da Semana</h3>
          <span className="text-xs text-primary">● Total</span>
        </div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={dowData} barSize={40} style={{ background: "transparent" }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8, fontSize: 12, color: "#f1f5f9" }}
              cursor={{ fill: "rgba(6,182,212,0.08)" }}
            />
            <Bar dataKey="total" radius={[4,4,0,0]} fill="#06b6d4" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Preview table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Prévia dos Dados</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Exibindo 10 de {(logs as any[]).length.toLocaleString("pt-BR")} registros</p>
          </div>
          <span className="text-xs text-muted-foreground">O arquivo CSV contém todos os {(logs as any[]).length.toLocaleString("pt-BR")} registros do período</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/20">
                {["Data/Hora","Decisão","Usuário","Dispositivo","Motivo"].map((h) => (
                  <th key={h} className="text-left px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>{Array.from({ length: 5 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-3 rounded bg-muted/50 animate-pulse" /></td>)}</tr>
                ))
              ) : previewLogs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro no período selecionado</td></tr>
              ) : previewLogs.map((log: any) => {
                const dc = DECISION_CONFIG[log.decision] ?? DECISION_CONFIG.erro;
                const Icon = dc.icon;
                return (
                  <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-[10px] text-muted-foreground whitespace-nowrap">{formatDT(log.occurredAt)}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border", dc.cls)}>
                        <Icon className="h-2.5 w-2.5" /> {dc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-foreground">{log.appUserId ? getUserName(log.appUserId) : <span className="text-muted-foreground">Desconhecido</span>}</td>
                    <td className="px-4 py-3 text-muted-foreground">{log.deviceId ? getDeviceName(log.deviceId) : "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{log.reason ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </DashboardLayout>
  );
}
