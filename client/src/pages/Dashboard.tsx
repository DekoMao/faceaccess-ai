import { trpc } from "@/lib/trpc";
import { MetricCard } from "@/components/ui/MetricCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2, Clock,
  Eye, FileText, ScanFace, Shield, ShieldCheck,
  TrendingUp, Users, Wifi, WifiOff, XCircle, Zap
} from "lucide-react";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ─── Period Selector ──────────────────────────────────────────────────────────
type Period = "today" | "7d" | "30d";
const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d",    label: "7 dias" },
  { value: "30d",   label: "30 dias" },
];

// ─── Quick Actions ────────────────────────────────────────────────────────────
const QUICK_ACTIONS = [
  { label: "Novo Usuário",       icon: Users,       href: "/users",       cls: "bg-blue-500/10 border-blue-500/30 text-blue-400 hover:bg-blue-500/20" },
  { label: "Cadastrar Face",     icon: Eye,         href: "/faces",       cls: "bg-cyan-500/10 border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20" },
  { label: "Nova Permissão",     icon: ShieldCheck, href: "/permissions", cls: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20" },
  { label: "Verificar Acesso",   icon: ScanFace,    href: "/verify",      cls: "bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20" },
  { label: "Exportar Relatório", icon: FileText,    href: "/reports",     cls: "bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20" },
];

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg text-xs">
      <p className="font-medium text-foreground mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full inline-block" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-semibold" style={{ color: p.color }}>{p.value}</span>
        </p>
      ))}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-14 rounded-xl" />
      <Skeleton className="h-16 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Skeleton className="h-64 rounded-xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [period, setPeriod] = useState<Period>("7d");
  const [, navigate] = useLocation();

  const { data: metrics, isLoading } = trpc.dashboard.metrics.useQuery();
  const { data: hourlyRaw = [] } = trpc.dashboard.accessByHour.useQuery();
  const { data: recentAudit = [] } = trpc.dashboard.recentAudit.useQuery({ limit: 6 });

  const authRate = useMemo(() => {
    if (!metrics) return 0;
    const total = metrics.totalAccesses ?? 0;
    const auth = metrics.totalAuthorized ?? 0;
    return total > 0 ? Math.round((auth / total) * 100) : 0;
  }, [metrics]);

  const pieData = useMemo(() => {
    if (!metrics) return [];
    return [
      { name: "Autorizado", value: metrics.totalAuthorized ?? 0, color: "#10b981" },
      { name: "Negado",     value: metrics.totalDenied ?? 0,     color: "#ef4444" },
      { name: "Erro",       value: metrics.totalErrors ?? 0,     color: "#f59e0b" },
    ].filter((d) => d.value > 0);
  }, [metrics]);

  const chartData = useMemo(() => {
    return hourlyRaw.map((d: any) => ({
      hora: `${d.hour}h`,
      Autorizados: d.autorizado ?? 0,
      Negados: d.negado ?? 0,
    }));
  }, [hourlyRaw]);

  if (isLoading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      {/* Header com seletor de período */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visão geral do sistema de controle de acesso</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1 self-start sm:self-auto">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150",
                period === p.value
                  ? "bg-card text-foreground shadow-sm border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Grid — 8 cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard title="Total de Acessos"       value={metrics?.totalAccesses ?? 0}  icon={Activity}       variant="primary" />
        <MetricCard title="Autorizados"             value={metrics?.totalAuthorized ?? 0} icon={CheckCircle2}   variant="success" />
        <MetricCard title="Negados"                 value={metrics?.totalDenied ?? 0}    icon={XCircle}        variant="danger" />
        <MetricCard
          title="Taxa de Autorização"
          value={`${authRate}%`}
          icon={TrendingUp}
          variant={authRate >= 80 ? "success" : authRate >= 50 ? "warning" : "danger"}
        />
        <MetricCard title="Dispositivos Online"     value={metrics?.devicesOnline ?? 0}  icon={Wifi}           variant="success" />
        <MetricCard
          title="Dispositivos Offline"
          value={metrics?.devicesOffline ?? 0}
          icon={WifiOff}
          variant={(metrics?.devicesOffline ?? 0) > 0 ? "danger" : "default"}
        />
        <MetricCard title="Usuários Ativos"         value={metrics?.activeUsers ?? 0}    icon={Users}          variant="info" />
        <MetricCard
          title="Alertas / Erros"
          value={metrics?.totalErrors ?? 0}
          icon={AlertTriangle}
          variant={(metrics?.totalErrors ?? 0) > 0 ? "warning" : "default"}
        />
      </div>

      {/* Barra de taxa de autorização */}
      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Taxa de Autorização Global
          </span>
          <span className={cn(
            "text-xl font-bold tabular-nums",
            authRate >= 80 ? "text-emerald-400" : authRate >= 50 ? "text-amber-400" : "text-red-400"
          )}>
            {authRate}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              authRate >= 80 ? "bg-emerald-500" : authRate >= 50 ? "bg-amber-500" : "bg-red-500"
            )}
            style={{ width: `${authRate}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
          <span>{metrics?.totalAuthorized ?? 0} autorizados</span>
          {metrics?.avgDecisionTimeMs && (
            <span>Tempo médio: <span className="font-mono">{Math.round(metrics.avgDecisionTimeMs)}ms</span></span>
          )}
          <span>{metrics?.totalDenied ?? 0} negados</span>
        </div>
      </div>

      {/* Ações Rápidas */}
      <div className="rounded-xl border border-border bg-card px-5 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Ações Rápidas</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.href}
                onClick={() => navigate(action.href)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-lg border p-3 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-ring",
                  action.cls
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-center leading-tight">{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Acessos por hora */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Acessos por Hora (últimas 24h)</h2>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="gAuth" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gDenied" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="hora" tick={{ fontSize: 10, fill: "#6b7280" }} />
                <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Area type="monotone" dataKey="Autorizados" stroke="#10b981" fill="url(#gAuth)" strokeWidth={2} dot={false} />
                <Area type="monotone" dataKey="Negados" stroke="#ef4444" fill="url(#gDenied)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState icon={BarChart3} title="Sem dados disponíveis" description="Nenhum acesso registrado nas últimas 24 horas." className="py-10" />
          )}
        </div>

        {/* Distribuição de decisões */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Distribuição de Decisões</h2>
          </div>
          {pieData.length > 0 ? (
            <div>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {pieData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                      <span className="text-muted-foreground">{d.name}</span>
                    </div>
                    <span className="font-semibold tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState icon={Shield} title="Sem dados" description="Nenhum acesso registrado ainda." className="py-8" />
          )}
        </div>
      </div>

      {/* Eventos Recentes de Auditoria */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Eventos de Auditoria Recentes</h2>
          </div>
          <Button variant="ghost" size="sm" className="text-xs h-7 px-2" onClick={() => navigate("/audit")}>
            Ver todos
          </Button>
        </div>
        {recentAudit.length > 0 ? (
          <div className="space-y-2">
            {recentAudit.map((a: any) => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                <div className="h-6 w-6 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <Activity className="h-3 w-3 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{a.action} — {a.entityType}</p>
                  {a.details && <p className="text-xs text-muted-foreground truncate">{a.details}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground flex-shrink-0">
                  {new Date(a.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Activity} title="Nenhum evento registrado" description="Os eventos de auditoria aparecerão aqui." className="py-8" />
        )}
      </div>
    </div>
  );
}
