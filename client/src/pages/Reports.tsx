import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { FileText, Download, Filter, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export default function Reports() {
  const [filters, setFilters] = useState({ decision: "all", from: "", to: "" });
  const [applied, setApplied] = useState({ decision: "all", from: "", to: "" });

  const { data: users = [] } = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const { data: logs = [], isLoading } = trpc.reports.accessLogs.useQuery({
    decision: applied.decision === "all" ? undefined : applied.decision,
    from: applied.from || undefined,
    to: applied.to || undefined,
    limit: 500,
    offset: 0,
  });

  const { data: csvData, refetch: fetchCsv } = trpc.reports.exportCsv.useQuery(
    { decision: applied.decision === "all" ? undefined : applied.decision, from: applied.from || undefined, to: applied.to || undefined },
    { enabled: false }
  );

  const handleExport = async () => {
    const result = await fetchCsv();
    if (!result.data?.csv) { toast.error("Nenhum dado para exportar"); return; }
    const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `faceaccess_logs_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`${result.data.count} registros exportados`);
  };

  const getUserName = (id: number | null) => users.find((u) => u.id === id)?.name ?? (id ? `#${id}` : "—");
  const getDeviceName = (id: number | null) => devices.find((d) => d.id === id)?.name ?? (id ? `#${id}` : "—");

  const decisionIcon = (d: string) => {
    if (d === "autorizado") return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
    if (d === "negado") return <XCircle className="w-3.5 h-3.5 text-red-400" />;
    return <AlertCircle className="w-3.5 h-3.5 text-yellow-400" />;
  };
  const decisionClass = (d: string) => d === "autorizado" ? "badge-autorizado" : d === "negado" ? "badge-negado" : "badge-erro";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Relatórios</h1>
            <p className="text-sm text-muted-foreground">Exportação e análise de logs de acesso</p>
          </div>
        </div>
        <Button onClick={handleExport} variant="outline" className="border-primary/30 text-primary hover:bg-primary/10">
          <Download className="w-4 h-4 mr-2" /> Exportar CSV
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-3 p-4 rounded-xl border border-border/50 bg-card">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mr-2">
          <Filter className="w-4 h-4" /> Filtros:
        </div>
        <Select value={filters.decision} onValueChange={(v) => setFilters({ ...filters, decision: v })}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Decisão" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="autorizado">Autorizado</SelectItem>
            <SelectItem value="negado">Negado</SelectItem>
            <SelectItem value="erro">Erro</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">De:</span>
          <Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="w-40" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Até:</span>
          <Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="w-40" />
        </div>
        <Button onClick={() => setApplied({ ...filters })} size="sm" className="bg-primary text-primary-foreground">Aplicar</Button>
        <Button variant="outline" size="sm" onClick={() => { const r = { decision: "all", from: "", to: "" }; setFilters(r); setApplied(r); }}>Limpar</Button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total", value: logs.length, color: "text-foreground" },
          { label: "Autorizados", value: logs.filter((l) => l.decision === "autorizado").length, color: "text-emerald-400" },
          { label: "Negados", value: logs.filter((l) => l.decision === "negado").length, color: "text-red-400" },
        ].map((s) => (
          <div key={s.label} className="p-4 rounded-xl border border-border/50 bg-card text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="text-muted-foreground">Data/Hora</TableHead>
              <TableHead className="text-muted-foreground">Usuário</TableHead>
              <TableHead className="text-muted-foreground">Dispositivo</TableHead>
              <TableHead className="text-muted-foreground">Decisão</TableHead>
              <TableHead className="text-muted-foreground">Distância</TableHead>
              <TableHead className="text-muted-foreground">Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Nenhum registro encontrado</TableCell></TableRow>
            ) : logs.map((l) => (
              <TableRow key={l.id} className="border-border/50 hover:bg-accent/30">
                <TableCell className="text-sm text-muted-foreground font-mono">{new Date(l.occurredAt).toLocaleString("pt-BR")}</TableCell>
                <TableCell className="text-foreground text-sm">{getUserName(l.appUserId)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{getDeviceName(l.deviceId)}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${decisionClass(l.decision)}`}>
                    {decisionIcon(l.decision)} {l.decision}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-sm text-foreground">{l.distance?.toFixed(4) ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground text-sm max-w-xs truncate">{l.reason ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
