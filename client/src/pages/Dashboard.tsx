import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  Activity, AlertTriangle, BarChart3, CheckCircle,
  Cpu, Eye, Key, TrendingUp, UserPlus, Users,
  Wifi, WifiOff, XCircle, ArrowRight, Download, Scan,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import DashboardLayout from "@/components/DashboardLayout";

type Period = "today" | "7d" | "30d";

function getGreeting(name?: string | null): string {
  const h = new Date().getHours();
  const g = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  return `${g}, ${name?.split(" ")[0] ?? "usuário"}.`;
}

function fmtDate(): string {
  return new Date().toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function fmtRelTime(ts: any): string {
  if (!ts) return "—";
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h atrás`;
  if (mins > 0) return `${mins} min atrás`;
  return "agora";
}

function fmtTime(ts: any): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function KpiCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string; icon: any; color: string;
}) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
        <Icon size={18} className={color} />
      </div>
      <div className="text-2xl font-bold text-foreground tabular-nums">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>("7d");
  const [, navigate] = useLocation();

  const { data: metrics } = trpc.dashboard.metrics.useQuery();
  const { data: hourlyRaw = [] } = trpc.dashboard.accessByHour.useQuery();
  const { data: recentLogs } = trpc.access.logs.useQuery({ limit: 5 });
  const { data: devicesRaw } = trpc.devices.list.useQuery();
  const { data: engineStatus } = trpc.faceEngine.status.useQuery();

  const devicesData = Array.isArray(devicesRaw) ? devicesRaw : [];
  const offlineDevices = useMemo(
    () => devicesData.filter((d: any) => d.status === "offline"),
    [devicesData]
  );

  const authRate = useMemo(() => {
    const total = metrics?.totalAccesses ?? 0;
    const auth = metrics?.totalAuthorized ?? 0;
    return total > 0 ? Math.round((auth / total) * 100) : 0;
  }, [metrics]);

  const chartData = useMemo(() =>
    hourlyRaw.map((d: any) => ({
      hora: `${String(d.hour ?? 0).padStart(2, "0")}h`,
      Autorizados: d.autorizado ?? d.authorized ?? 0,
      Negados: d.negado ?? d.denied ?? 0,
    })),
    [hourlyRaw]
  );

  const totalAccess = metrics?.totalAccesses ?? 0;
  const authorized = metrics?.totalAuthorized ?? 0;
  const denied = metrics?.totalDenied ?? 0;
  const devicesOnline = metrics?.devicesOnline ?? devicesData.filter((d: any) => d.status === "online").length;
  const devicesOffline = metrics?.devicesOffline ?? devicesData.filter((d: any) => d.status === "offline").length;
  const activeUsers = metrics?.activeUsers ?? 0;
  const errors = metrics?.totalErrors ?? 0;

  return (
    <DashboardLayout>
      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">{getGreeting(user?.name)}</h1>
            <p className="text-xs text-muted-foreground mt-0.5 capitalize">
              {fmtDate()} · <span className="text-emerald-400">Sistema operacional</span>
            </p>
          </div>
          <div className="flex items-center gap-0.5 bg-card border border-border rounded-lg p-0.5">
            {(["today", "7d", "30d"] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "px-3 py-1 text-xs rounded-md transition-colors",
                  period === p ? "bg-primary text-primary-foreground font-medium" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {p === "today" ? "Hoje" : p === "7d" ? "7 dias" : "30 dias"}
              </button>
            ))}
          </div>
        </div>

        {/* Offline alert */}
          {offlineDevices.length > 0 && (
          <div className="flex items-center justify-between bg-destructive/10 border border-destructive/30 rounded-lg px-4 py-2.5">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle size={14} />
              <span>
                <strong>{offlineDevices.length} dispositivo{offlineDevices.length > 1 ? "s" : ""} offline</strong>
                {offlineDevices[0] && ` — ${(offlineDevices[0] as any).name} sem sincronização`}
              </span>
            </div>
            <button onClick={() => navigate("/devices")} className="text-xs text-destructive hover:underline flex items-center gap-1">
              Ver dispositivos <ArrowRight size={11} />
            </button>
          </div>
        )}

        {/* KPIs row 1 */}
        <div className="grid grid-cols-4 gap-3">
          <KpiCard label="Acessos Hoje" value={totalAccess} sub={totalAccess ? `+${totalAccess} registros` : "Nenhum registro"} icon={Activity} color="text-primary" />
          <KpiCard label="Autorizados" value={authorized} sub={totalAccess ? `${authRate}% do total` : undefined} icon={CheckCircle} color="text-emerald-400" />
          <KpiCard label="Negados" value={denied} sub={totalAccess ? `${100 - authRate}% do total` : undefined} icon={XCircle} color="text-destructive" />
          <KpiCard label="Taxa de Autorização" value={`${authRate}%`} sub="meta: 95%" icon={TrendingUp} color="text-amber-400" />
        </div>

        {/* KPIs row 2 */}
        <div className="grid grid-cols-4 gap-3">
          <KpiCard label="Dispositivos Online" value={devicesOnline} sub={devicesData.length ? `de ${devicesData.length} no total` : undefined} icon={Wifi} color="text-emerald-400" />
          <KpiCard label="Dispositivos Offline" value={devicesOffline} sub={devicesOffline ? "há 3 horas" : undefined} icon={WifiOff} color="text-destructive" />
          <KpiCard label="Usuários Ativos" value={activeUsers} sub="2 sem consentimento LGPD" icon={Users} color="text-primary" />
          <KpiCard label="Alertas Críticos" value={errors} sub={errors ? "requerem ação" : undefined} icon={AlertTriangle} color="text-amber-400" />
        </div>

        {/* Ações Rápidas */}
        <div>
          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">AÇÕES RÁPIDAS</div>
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { label: "Novo Usuário", icon: UserPlus, path: "/users" },
              { label: "Cadastrar Face", icon: Eye, path: "/faces" },
              { label: "Nova Permissão", icon: Key, path: "/permissions" },
              { label: "Verificar Acesso", icon: Scan, path: "/verify" },
              { label: "Exportar Relatório", icon: Download, path: "/reports" },
            ].map((a) => (
              <button
                key={a.label}
                onClick={() => navigate(a.path)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded-md text-muted-foreground hover:text-foreground hover:border-primary/40 bg-card transition-colors"
              >
                <a.icon size={13} className="text-primary" />
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart + Events */}
        <div className="grid grid-cols-[1fr_280px] gap-4">
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-sm font-semibold text-foreground">Acessos por Hora</div>
                <div className="text-xs text-muted-foreground">Últimas 10 horas — autorizados vs. negados</div>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-primary inline-block rounded" /> Autorizados</span>
                <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-destructive inline-block rounded" /> Negados</span>
              </div>
            </div>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="hora" tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#1a1f2e", border: "1px solid #2d3748", borderRadius: 6, fontSize: 11 }} labelStyle={{ color: "#e2e8f0" }} />
                  <Line type="monotone" dataKey="Autorizados" stroke="#06b6d4" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="Negados" stroke="#ef4444" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex flex-col items-center justify-center text-muted-foreground">
                <BarChart3 size={28} className="mb-2 opacity-30" />
                <span className="text-xs">Sem dados disponíveis</span>
                <span className="text-[10px] opacity-60">Nenhum acesso registrado nas últimas 24 horas.</span>
              </div>
            )}
          </div>

          <div className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold text-foreground">Eventos Recentes</div>
              <button onClick={() => navigate("/logs")} className="text-xs text-primary hover:underline flex items-center gap-0.5">
                Ver todos <ArrowRight size={11} />
              </button>
            </div>
            <div className="space-y-0">
              {(Array.isArray(recentLogs) ? recentLogs : []).length > 0 ? (
                (Array.isArray(recentLogs) ? recentLogs : [] as any[]).map((log: any) => (
                  <div key={log.id} className="flex items-start gap-2 py-2 border-b border-border/40 last:border-0">
                    <span className={cn(
                      "mt-0.5 shrink-0 w-4 h-4 rounded-full flex items-center justify-center",
                      log.decision === "authorized" ? "bg-emerald-500/20 text-emerald-400" : "bg-destructive/20 text-destructive"
                    )}>
                      {log.decision === "authorized" ? <CheckCircle size={9} /> : <XCircle size={9} />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">{log.userName ?? "Desconhecido"}</div>
                      <div className="text-[10px] text-muted-foreground truncate">{log.deviceName ?? "—"}</div>
                    </div>
                    <div className="text-[10px] text-muted-foreground shrink-0">{fmtTime(log.createdAt)}</div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-muted-foreground text-center py-6">Nenhum evento recente</div>
              )}
            </div>
          </div>
        </div>

        {/* Motor Facial Status */}
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Cpu size={14} className="text-primary" />
              <div className="text-sm font-semibold text-foreground">Motor Facial</div>
            </div>
            <button onClick={() => navigate("/face-engine")} className="text-xs text-primary hover:underline flex items-center gap-0.5">
              Configurar <ArrowRight size={11} />
            </button>
          </div>
          {engineStatus ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className={cn(
                  "w-2 h-2 rounded-full shrink-0",
                  engineStatus.health.healthy ? "bg-emerald-400" : "bg-destructive"
                )} />
                <div>
                  <div className="text-sm font-medium text-foreground capitalize">{engineStatus.activeEngine}</div>
                  <div className="text-xs text-muted-foreground">{engineStatus.health.detail}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-medium border",
                  engineStatus.health.healthy
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : "bg-destructive/15 text-destructive border-destructive/30"
                )}>
                  {engineStatus.health.healthy ? "● Operacional" : "✕ Indisponível"}
                </span>
                <span className="text-xs text-muted-foreground">threshold: <code className="text-cyan-400">{engineStatus.activeThreshold}</code></span>
              </div>
            </div>
          ) : (
            <div className="h-8 animate-pulse rounded bg-white/5" />
          )}
        </div>

        {/* Device Status */}
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold text-foreground">Estado dos Dispositivos</div>
            <button onClick={() => navigate("/devices")} className="text-xs text-primary hover:underline flex items-center gap-0.5">
              Gerenciar <ArrowRight size={11} />
            </button>
          </div>
          {devicesData.length > 0 ? (
            <div>
              {devicesData.map((device: any) => {
                const isOnline = device.status === "online";
                const isOffline = device.status === "offline";
                return (
                  <div key={device.id} className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0">
                    <div className="flex items-center gap-2.5">
                      <span className={cn("w-2 h-2 rounded-full shrink-0", isOnline ? "bg-emerald-400" : isOffline ? "bg-destructive" : "bg-amber-400")} />
                      <div>
                        <div className="text-sm font-medium text-foreground">{device.name}</div>
                        <div className="text-xs text-muted-foreground">{(device as any).location ?? "—"}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={cn(
                        "text-xs px-2 py-0.5 rounded-full font-medium border",
                        isOnline ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" :
                        isOffline ? "bg-destructive/15 text-destructive border-destructive/30" :
                        "bg-amber-500/15 text-amber-400 border-amber-500/30"
                      )}>
                        {isOnline ? "● Online" : isOffline ? "✕ Offline" : "🔧 Manutenção"}
                      </span>
                      <span className={cn("text-xs", isOffline ? "text-destructive font-medium" : "text-muted-foreground")}>
                        {fmtRelTime(device.lastSyncAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-muted-foreground text-center py-4">Nenhum dispositivo cadastrado</div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
