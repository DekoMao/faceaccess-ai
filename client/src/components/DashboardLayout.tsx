import { useAuth } from "@/_core/hooks/useAuth";
import { cn } from "@/lib/utils";
import {
  Activity, ChevronLeft, ChevronRight, Cpu, FileBarChart,
  Key, LayoutDashboard, LogOut, MonitorSpeaker, Scan,
  ShieldCheck, Users, Eye,
} from "lucide-react";
import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";

const NAV_GROUPS = [
  {
    label: "OPERAÇÃO",
    items: [
      { label: "Painel", icon: LayoutDashboard, path: "/" },
      { label: "Verificação Facial", icon: Scan, path: "/verify" },
    ],
  },
  {
    label: "CADASTROS",
    items: [
      { label: "Usuários", icon: Users, path: "/users" },
      { label: "Faces Biométricas", icon: Eye, path: "/faces" },
      { label: "Dispositivos", icon: MonitorSpeaker, path: "/devices" },
      { label: "Permissões", icon: Key, path: "/permissions" },
    ],
  },
  {
    label: "MONITORAMENTO",
    items: [
      { label: "Logs de Acesso", icon: Activity, path: "/logs" },
      { label: "Relatórios", icon: FileBarChart, path: "/reports" },
    ],
  },
  {
    label: "GOVERNANÇA",
    items: [
      { label: "Auditoria", icon: ShieldCheck, path: "/audit" },
      { label: "Motor Facial", icon: Cpu, path: "/face-engine" },
    ],
  },
];

function getInitials(name?: string | null): string {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}

function getAvatarColor(name?: string | null): string {
  const colors = [
    "bg-cyan-500", "bg-blue-500", "bg-violet-500", "bg-emerald-500",
    "bg-rose-500", "bg-amber-500", "bg-pink-500", "bg-indigo-500",
  ];
  if (!name) return colors[0];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

function getRoleLabel(role?: string | null): string {
  if (role === "admin") return "Administrador";
  if (role === "operator") return "Operador";
  if (role === "auditor") return "Auditor";
  return role ?? "Usuário";
}

function getBreadcrumb(path: string): string {
  const map: Record<string, string> = {
    "/": "Painel",
    "/verify": "Verificação Facial",
    "/users": "Usuários",
    "/faces": "Faces Biométricas",
    "/devices": "Dispositivos",
    "/permissions": "Permissões",
    "/logs": "Logs de Acesso",
    "/reports": "Relatórios",
    "/audit": "Auditoria",
    "/face-engine": "Motor Facial",
  };
  return map[path] ?? "Página";
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "flex flex-col bg-card border-r border-border transition-all duration-200 shrink-0",
          collapsed ? "w-14" : "w-[152px]"
        )}
      >
        {/* Logo */}
        <div className={cn("flex items-center gap-2 px-3 py-4 border-b border-border", collapsed && "justify-center px-0")}>
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
            <Eye size={14} className="text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="text-sm font-bold text-foreground">FaceAccess</div>
              <div className="text-[10px] text-muted-foreground">AI</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="text-[9px] font-semibold text-muted-foreground/60 tracking-widest px-1 mb-1">
                  {group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = location === item.path;
                  return (
                    <Link key={item.path} href={item.path}>
                      <div
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-xs",
                          active
                            ? "bg-primary/15 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                          collapsed && "justify-center px-0"
                        )}
                        title={collapsed ? item.label : undefined}
                      >
                        <item.icon size={14} className={active ? "text-primary" : ""} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer — user + logout */}
        <div className="border-t border-border p-2 space-y-1">
          {!collapsed && user && (
            <div className="flex items-center gap-2 px-1 py-1">
              <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0", getAvatarColor(user.name))}>
                {getInitials(user.name)}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-foreground truncate">{user.name ?? "Usuário"}</div>
                <div className="text-[10px] text-muted-foreground truncate">{getRoleLabel(user.role)}</div>
              </div>
            </div>
          )}
          <button
            onClick={() => logout()}
            className={cn(
              "flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors",
              collapsed && "justify-center px-0"
            )}
            title={collapsed ? "Sair" : undefined}
          >
            <LogOut size={13} />
            {!collapsed && <span>Sair</span>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-11 border-b border-border bg-card flex items-center justify-between px-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>FaceAccess AI</span>
            <span>/</span>
            <span className="text-foreground font-medium">{getBreadcrumb(location)}</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Notification bell placeholder */}
            <button className="w-7 h-7 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
              <span className="text-xs">🔔</span>
            </button>
            {/* User avatar */}
            {user && (
              <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0", getAvatarColor(user.name))}>
                {getInitials(user.name)}
              </div>
            )}
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="fixed left-0 bottom-20 z-50 w-4 h-8 bg-card border border-border rounded-r-md flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        style={{ left: collapsed ? "3.5rem" : "9.5rem" }}
      >
        {collapsed ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
      </button>
    </div>
  );
}
