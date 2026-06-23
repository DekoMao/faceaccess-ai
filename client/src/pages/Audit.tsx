import { trpc } from "@/lib/trpc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ShieldCheck } from "lucide-react";

export default function AuditPage() {
  const { data: logs = [], isLoading } = trpc.reports.auditLogs.useQuery({ limit: 200 });

  const actionColors: Record<string, string> = {
    create: "text-emerald-400",
    update: "text-blue-400",
    delete: "text-red-400",
    login: "text-purple-400",
    logout: "text-amber-400",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Auditoria</h1>
          <p className="text-sm text-muted-foreground">Registro de todas as ações administrativas</p>
        </div>
      </div>

      <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="text-muted-foreground">Data/Hora</TableHead>
              <TableHead className="text-muted-foreground">Ação</TableHead>
              <TableHead className="text-muted-foreground">Entidade</TableHead>
              <TableHead className="text-muted-foreground">ID Entidade</TableHead>
              <TableHead className="text-muted-foreground">Usuário</TableHead>
              <TableHead className="text-muted-foreground">Detalhes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Nenhum evento de auditoria registrado</TableCell></TableRow>
            ) : logs.map((l: any) => (
              <TableRow key={l.id} className="border-border/50 hover:bg-accent/30">
                <TableCell className="text-sm text-muted-foreground font-mono">{new Date(l.createdAt).toLocaleString("pt-BR")}</TableCell>
                <TableCell>
                  <span className={`text-sm font-medium ${actionColors[l.action] ?? "text-foreground"}`}>{l.action}</span>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">{l.entityType}</TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">{l.entityId ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{l.performedBy ?? "sistema"}</TableCell>
                <TableCell className="text-muted-foreground text-sm max-w-xs truncate">{l.details ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
