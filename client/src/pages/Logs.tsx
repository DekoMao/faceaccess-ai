import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, XCircle, AlertCircle, ClipboardList, Filter } from "lucide-react";

export default function Logs() {
  const [filters, setFilters] = useState({ decision: "all", from: "", to: "", limit: 100 });
  const [applied, setApplied] = useState({ decision: "all", from: "", to: "", limit: 100 });

  const { data: logs = [], isLoading } = trpc.access.logs.useQuery({
    decision: applied.decision === "all" ? undefined : applied.decision,
    from: applied.from || undefined,
    to: applied.to || undefined,
    limit: applied.limit,
    offset: 0,
  });

  const decisionIcon = (d: string) => {
    if (d === "autorizado") return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    if (d === "negado") return <XCircle className="w-4 h-4 text-red-400" />;
    return <AlertCircle className="w-4 h-4 text-yellow-400" />;
  };
  const decisionClass = (d: string) => d === "autorizado" ? "badge-autorizado" : d === "negado" ? "badge-negado" : "badge-erro";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
          <ClipboardList className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Logs de Acesso</h1>
          <p className="text-sm text-muted-foreground">Histórico completo de tentativas de acesso</p>
        </div>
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
          <Input type="datetime-local" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="w-48" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Até:</span>
          <Input type="datetime-local" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="w-48" />
        </div>
        <Button onClick={() => setApplied({ ...filters })} size="sm" className="bg-primary text-primary-foreground">Aplicar</Button>
        <Button variant="outline" size="sm" onClick={() => { const r = { decision: "all", from: "", to: "", limit: 100 }; setFilters(r); setApplied(r); }}>Limpar</Button>
      </div>

      {/* Contadores */}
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
              <TableHead className="text-muted-foreground">Decisão</TableHead>
              <TableHead className="text-muted-foreground">Usuário ID</TableHead>
              <TableHead className="text-muted-foreground">Dispositivo ID</TableHead>
              <TableHead className="text-muted-foreground">Distância</TableHead>
              <TableHead className="text-muted-foreground">Motivo</TableHead>
              <TableHead className="text-muted-foreground">Modo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Nenhum log encontrado</TableCell></TableRow>
            ) : logs.map((l) => (
              <TableRow key={l.id} className="border-border/50 hover:bg-accent/30">
                <TableCell className="text-sm text-muted-foreground font-mono">{new Date(l.occurredAt).toLocaleString("pt-BR")}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${decisionClass(l.decision)}`}>
                    {decisionIcon(l.decision)} {l.decision}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground font-mono text-sm">{l.appUserId ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground font-mono text-sm">{l.deviceId ?? "—"}</TableCell>
                <TableCell className="font-mono text-sm text-foreground">{l.distance?.toFixed(4) ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground text-sm max-w-xs truncate">{l.reason ?? "—"}</TableCell>
                <TableCell>
                  <span className={`text-xs ${l.isOnline ? "text-emerald-400" : "text-amber-400"}`}>
                    {l.isOnline ? "Online" : "Offline"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
