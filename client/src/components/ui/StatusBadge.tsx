import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, AlertTriangle, Clock, Wifi, WifiOff, Wrench, ShieldCheck, ShieldX, AlertCircle } from "lucide-react";

type StatusVariant =
  | "authorized" | "denied" | "error"
  | "active" | "inactive"
  | "online" | "offline" | "maintenance"
  | "admin" | "operator" | "auditor"
  | "success" | "warning" | "info" | "pending"
  | "lgpd-ok" | "lgpd-missing";

interface StatusBadgeProps {
  variant: StatusVariant;
  label?: string;
  size?: "sm" | "md";
  showIcon?: boolean;
  className?: string;
}

const config: Record<StatusVariant, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  className: string;
}> = {
  authorized:  { label: "Autorizado",    icon: CheckCircle2,  className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  denied:      { label: "Negado",        icon: XCircle,       className: "bg-red-500/15 text-red-400 border-red-500/30" },
  error:       { label: "Erro",          icon: AlertCircle,   className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  active:      { label: "Ativo",         icon: CheckCircle2,  className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  inactive:    { label: "Inativo",       icon: XCircle,       className: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30" },
  online:      { label: "Online",        icon: Wifi,          className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  offline:     { label: "Offline",       icon: WifiOff,       className: "bg-red-500/15 text-red-400 border-red-500/30" },
  maintenance: { label: "Manutenção",    icon: Wrench,        className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  admin:       { label: "Admin",         icon: ShieldCheck,   className: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  operator:    { label: "Operador",      icon: ShieldCheck,   className: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
  auditor:     { label: "Auditor",       icon: ShieldCheck,   className: "bg-purple-500/15 text-purple-400 border-purple-500/30" },
  success:     { label: "Sucesso",       icon: CheckCircle2,  className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  warning:     { label: "Atenção",       icon: AlertTriangle, className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  info:        { label: "Info",          icon: AlertCircle,   className: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  pending:     { label: "Pendente",      icon: Clock,         className: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30" },
  "lgpd-ok":   { label: "LGPD OK",      icon: ShieldCheck,   className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  "lgpd-missing":{ label: "Sem LGPD",   icon: ShieldX,       className: "bg-red-500/15 text-red-400 border-red-500/30" },
};

export function StatusBadge({ variant, label, size = "md", showIcon = true, className }: StatusBadgeProps) {
  const cfg = config[variant];
  const Icon = cfg.icon;
  const displayLabel = label ?? cfg.label;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border font-medium",
        size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2 py-0.5 text-xs",
        cfg.className,
        className
      )}
    >
      {showIcon && <Icon className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />}
      {displayLabel}
    </span>
  );
}

export function roleToVariant(role: string): StatusVariant {
  if (role === "Admin") return "admin";
  if (role === "Operador") return "operator";
  if (role === "Auditor") return "auditor";
  return "info";
}

export function decisionToVariant(decision: string): StatusVariant {
  if (decision === "autorizado") return "authorized";
  if (decision === "negado") return "denied";
  return "error";
}

export function deviceStatusToVariant(status: string): StatusVariant {
  if (status === "online") return "online";
  if (status === "offline") return "offline";
  if (status === "manutencao") return "maintenance";
  return "offline";
}
