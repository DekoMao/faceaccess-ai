import { trpc } from "@/lib/trpc";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Activity, Users, Cpu, CheckCircle2, XCircle, AlertCircle, TrendingUp, Wifi, WifiOff } from "lucide-react";

export default function Dashboard() {
  const { data: metrics } = trpc.dashboard.metrics.useQuery();
  const { data: hourlyData = [] } = trpc.dashboard.accessByHour.useQuery();
  const { data: recentAudit = [] } = trpc.dashboard.recentAudit.useQuery({ limit: 10 });

  const pieData = metrics ? [
    { name: "Autorizado", value: metrics.totalAuthorized, color: "#10b981" },
    { name: "Negado", value: metrics.totalDenied, color: "#ef4444" },
    { name: "Erro", value: metrics.totalErrors, color: "#f59e0b" },
  ].filter((d) => d.value > 0) : [];

  const statCards = [
    { label: "Total de Acessos", value: metrics?.totalAccesses ?? 0, icon: Activity, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
    { label: "Autorizados", value: metrics?.totalAuthorized ?? 0, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
    { label: "Negados", value: metrics?.totalDenied ?? 0, icon: XCircle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
    { label: "Usuários Ativos", value: metrics?.activeUsers ?? 0, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
    { label: "Dispositivos Online", value: metrics?.devicesOnline ?? 0, icon: Wifi, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
    { label: "Dispositivos Offline", value: metrics?.devicesOffline ?? 0, icon: WifiOff, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
  ];

  const authRate = metrics && metrics.totalAccesses > 0
    ? ((metrics.totalAuthorized / metrics.totalAccesses) * 100).toFixed(1)
    : "0.0";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visão geral do sistema de controle de acesso</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className={`p-4 rounded-xl border ${s.bg} flex items-center gap-4`}>
            <div className={`w-10 h-10 rounded-lg bg-card flex items-center justify-center flex-shrink-0`}>
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value.toLocaleString("pt-BR")}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Taxa de autorização */}
      <div className="p-5 rounded-xl border border-border/50 bg-card">
        <div className="flex items-center justify-between mb-3">
          <p className="font-medium text-foreground">Taxa de Autorização</p>
          <p className="text-2xl font-bold text-primary">{authRate}%</p>
        </div>
        <div className="w-full bg-border/50 rounded-full h-3">
          <div
            className="h-3 rounded-full bg-gradient-to-r from-primary to-emerald-400 transition-all duration-700"
            style={{ width: `${authRate}%` }}
          />
        </div>
        {metrics?.avgDecisionTimeMs && (
          <p className="text-xs text-muted-foreground mt-2">
            Tempo médio de decisão: <span className="text-foreground font-mono">{metrics.avgDecisionTimeMs.toFixed(0)}ms</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico de barras — acessos por hora */}
        <div className="lg:col-span-2 p-5 rounded-xl border border-border/50 bg-card">
          <h2 className="font-semibold text-foreground mb-4">Acessos por Hora (últimas 24h)</h2>
          {hourlyData.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">Sem dados disponíveis</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={hourlyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.025 240)" />
                <XAxis dataKey="hour" tick={{ fill: "oklch(0.60 0.04 220)", fontSize: 11 }} />
                <YAxis tick={{ fill: "oklch(0.60 0.04 220)", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "oklch(0.14 0.018 240)", border: "1px solid oklch(0.22 0.025 240)", borderRadius: "8px", color: "oklch(0.92 0.02 220)" }}
                />
                <Bar dataKey="autorizado" name="Autorizado" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="negado" name="Negado" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Gráfico de pizza */}
        <div className="p-5 rounded-xl border border-border/50 bg-card">
          <h2 className="font-semibold text-foreground mb-4">Distribuição de Decisões</h2>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">Sem dados</div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={3}>
                    {pieData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "oklch(0.14 0.018 240)", border: "1px solid oklch(0.22 0.025 240)", borderRadius: "8px", color: "oklch(0.92 0.02 220)" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 w-full">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ background: d.color }} />
                      <span className="text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-mono text-foreground">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Auditoria recente */}
      <div className="p-5 rounded-xl border border-border/50 bg-card">
        <h2 className="font-semibold text-foreground mb-4">Eventos de Auditoria Recentes</h2>
        {recentAudit.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-6">Nenhum evento registrado</p>
        ) : (
          <div className="space-y-2">
            {recentAudit.map((a: any) => (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-accent/20 border border-border/30">
                <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">{a.action} — {a.entityType} #{a.entityId}</p>
                  {a.details && <p className="text-xs text-muted-foreground truncate">{a.details}</p>}
                </div>
                <span className="text-xs text-muted-foreground flex-shrink-0">{new Date(a.createdAt).toLocaleString("pt-BR")}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
