import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { cn } from "@/lib/utils";
import {
  Activity, BarChart3, ChevronLeft, ChevronRight, ClipboardList, Eye,
  FileText, LayoutDashboard, LogOut, Menu, ScanFace, Settings, Shield,
  ShieldCheck, Users, Wifi, X, Bell, Search
} from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

// ─── Nav Items ────────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Operação",
    items: [
      { label: "Dashboard",         href: "/dashboard",   icon: LayoutDashboard },
      { label: "Verificação Facial", href: "/verify",      icon: ScanFace },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { label: "Usuários",    href: "/users",       icon: Users },
      { label: "Faces",       href: "/faces",       icon: Eye },
      { label: "Dispositivos",href: "/devices",     icon: Wifi },
      { label: "Permissões",  href: "/permissions", icon: ShieldCheck },
    ],
  },
  {
    label: "Monitoramento",
    items: [
      { label: "Logs de Acesso", href: "/logs",    icon: Activity },
      { label: "Relatórios",     href: "/reports", icon: FileText },
    ],
  },
  {
    label: "Governança",
    items: [
      { label: "Auditoria", href: "/audit", icon: ClipboardList },
    ],
  },
];

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => { logout(); window.location.href = "/"; },
    onError: () => toast.error("Erro ao sair. Tente novamente."),
  });

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-sidebar border-r border-sidebar-border transition-all duration-200 ease-out",
        collapsed ? "w-14" : "w-56"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center border-b border-sidebar-border h-14 px-3 flex-shrink-0",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center flex-shrink-0">
              <Shield className="h-4 w-4 text-primary" />
            </div>
            <span className="font-bold text-sm text-foreground truncate">FaceAccess AI</span>
          </div>
        )}
        {collapsed && (
          <div className="h-7 w-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <Shield className="h-4 w-4 text-primary" />
          </div>
        )}
        <button
          onClick={onToggle}
          className={cn(
            "rounded-md p-1 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors",
            collapsed && "hidden"
          )}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = location === item.href || location.startsWith(item.href + "/");
                const Icon = item.icon;
                const navItem = (
                  <li key={item.href}>
                    <Link href={item.href}>
                      <span className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium transition-all duration-100 cursor-pointer",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground border border-sidebar-border"
                          : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                        collapsed && "justify-center px-2"
                      )}>
                        <Icon className={cn("flex-shrink-0", active ? "text-primary" : "", collapsed ? "h-4.5 w-4.5" : "h-4 w-4")} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && active && (
                          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                        )}
                      </span>
                    </Link>
                  </li>
                );

                if (collapsed) {
                  return (
                    <Tooltip key={item.href} delayDuration={0}>
                      <TooltipTrigger asChild>{navItem}</TooltipTrigger>
                      <TooltipContent side="right" className="text-xs">{item.label}</TooltipContent>
                    </Tooltip>
                  );
                }
                return navItem;
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="border-t border-sidebar-border p-2 flex-shrink-0">
        {collapsed ? (
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <button
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                className="w-full flex justify-center p-2 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-red-400 transition-colors"
                aria-label="Sair"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="text-xs">Sair</TooltipContent>
          </Tooltip>
        ) : (
          <div className="flex items-center gap-2 px-1 py-1">
            <Avatar className="h-7 w-7 flex-shrink-0">
              <AvatarFallback className="text-xs bg-primary/20 text-primary font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user?.name ?? "Usuário"}</p>
              <p className="text-[10px] text-sidebar-foreground/50 truncate">{user?.email ?? ""}</p>
            </div>
            <button
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="p-1.5 rounded-md text-sidebar-foreground/50 hover:text-red-400 hover:bg-sidebar-accent transition-colors flex-shrink-0"
              aria-label="Sair"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── Mobile Nav ───────────────────────────────────────────────────────────────

function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => { logout(); window.location.href = "/"; },
  });

  useEffect(() => { onClose(); }, [location]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex flex-col w-64 bg-sidebar border-r border-sidebar-border h-full overflow-y-auto">
        <div className="flex items-center justify-between px-4 h-14 border-b border-sidebar-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-bold text-sm">FaceAccess AI</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-sidebar-accent" aria-label="Fechar menu">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-2 mb-1 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/40">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = location === item.href;
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link href={item.href}>
                        <span className={cn(
                          "flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm font-medium cursor-pointer",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground hover:bg-sidebar-accent/60"
                        )}>
                          <Icon className={cn("h-4 w-4 flex-shrink-0", active && "text-primary")} />
                          {item.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2 mb-2">
            <Avatar className="h-7 w-7">
              <AvatarFallback className="text-xs bg-primary/20 text-primary">
                {user?.name?.charAt(0).toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{user?.name ?? "Usuário"}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email ?? ""}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-red-400 hover:text-red-300 hover:bg-red-500/10 gap-2"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

function getPageTitle(pathname: string): { title: string; breadcrumb: string[] } {
  const map: Record<string, { title: string; breadcrumb: string[] }> = {
    "/dashboard":   { title: "Dashboard",          breadcrumb: ["Dashboard"] },
    "/users":       { title: "Usuários",            breadcrumb: ["Cadastros", "Usuários"] },
    "/faces":       { title: "Faces Biométricas",   breadcrumb: ["Cadastros", "Faces"] },
    "/devices":     { title: "Dispositivos",        breadcrumb: ["Cadastros", "Dispositivos"] },
    "/permissions": { title: "Permissões",          breadcrumb: ["Cadastros", "Permissões"] },
    "/verify":      { title: "Verificação Facial",  breadcrumb: ["Operação", "Verificação Facial"] },
    "/logs":        { title: "Logs de Acesso",      breadcrumb: ["Monitoramento", "Logs"] },
    "/reports":     { title: "Relatórios",          breadcrumb: ["Monitoramento", "Relatórios"] },
    "/audit":       { title: "Auditoria",           breadcrumb: ["Governança", "Auditoria"] },
  };
  return map[pathname] ?? { title: "FaceAccess AI", breadcrumb: [] };
}

function TopBar({ onMenuClick, collapsed, onToggleCollapse }: {
  onMenuClick: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const [location] = useLocation();
  const { title, breadcrumb } = getPageTitle(location);

  return (
    <header className="h-14 border-b border-border bg-surface/80 backdrop-blur-sm flex items-center gap-3 px-4 flex-shrink-0">
      {/* Mobile menu button */}
      <button
        className="lg:hidden p-1.5 rounded-md hover:bg-accent text-muted-foreground"
        onClick={onMenuClick}
        aria-label="Abrir menu"
      >
        <Menu className="h-4 w-4" />
      </button>

      {/* Desktop collapse toggle */}
      <button
        className="hidden lg:flex p-1.5 rounded-md hover:bg-accent text-muted-foreground"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
        {breadcrumb.map((item, i) => (
          <span key={i} className="flex items-center gap-1">
            {i > 0 && <span className="opacity-30">/</span>}
            <span className={i === breadcrumb.length - 1 ? "text-foreground font-semibold" : ""}>
              {item}
            </span>
          </span>
        ))}
      </div>

      <div className="flex-1" />

      {/* Right actions */}
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="p-1.5 rounded-md hover:bg-accent text-muted-foreground" aria-label="Notificações">
              <Bell className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Notificações</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}

// ─── Main Layout ──────────────────────────────────────────────────────────────

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center animate-pulse">
            <Shield className="h-4 w-4 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center">
              <Shield className="h-7 w-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">FaceAccess AI</h1>
            <p className="text-sm text-muted-foreground mt-1">Controle de acesso biométrico facial</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">Entrar para continuar</h2>
              <p className="text-xs text-muted-foreground mt-1">Acesse sua conta para abrir o painel de controle.</p>
            </div>
            <Button asChild className="w-full gap-2">
              <a href={getLoginUrl()}>
                <ShieldCheck className="h-4 w-4" />
                Entrar com Manus
              </a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex flex-shrink-0">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </div>

      {/* Mobile Nav */}
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
        />
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 max-w-[1400px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
