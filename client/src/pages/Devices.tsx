import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Camera, Cpu, Eye, MonitorCheck, Pencil, Plus, Router, ScanLine, Search, Wifi, WifiOff, Wrench } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Types ────────────────────────────────────────────────────────────────────
const emptyForm = {
  name: "", code: "", location: "",
  deviceType: "camera" as "camera" | "catraca" | "leitor" | "outro",
  status: "offline" as "online" | "offline" | "manutencao",
};

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }> = {
  online:     { label: "Online",      cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", icon: Wifi },
  offline:    { label: "Offline",     cls: "bg-muted text-muted-foreground border-border",             icon: WifiOff },
  manutencao: { label: "Manutenção",  cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",       icon: Wrench },
};

const TYPE_LABELS: Record<string, string> = {
  camera:  "Câmera",
  catraca: "Catraca",
  leitor:  "Leitor",
  outro:   "Outro",
};

// ─── Summary Cards ────────────────────────────────────────────────────────────
function SummaryCard({ label, value, icon: Icon, cls }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; cls: string }) {
  return (
    <div className={cn("rounded-xl border p-4 flex items-center gap-3", cls)}>
      <div className="h-9 w-9 rounded-lg bg-card flex items-center justify-center flex-shrink-0">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs opacity-80">{label}</p>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Devices() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "online" | "offline" | "manutencao">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editDevice, setEditDevice] = useState<any>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const utils = trpc.useUtils();
  const { data: devices = [], isLoading } = trpc.devices.list.useQuery();

  const createMutation = trpc.devices.create.useMutation({
    onSuccess: () => { toast.success("Dispositivo cadastrado"); utils.devices.list.invalidate(); setDialogOpen(false); setForm({ ...emptyForm }); },
    onError: (e) => toast.error(e.message),
  });
  const updateMutation = trpc.devices.update.useMutation({
    onSuccess: () => { toast.success("Dispositivo atualizado"); utils.devices.list.invalidate(); setDialogOpen(false); setEditDevice(null); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.devices.delete.useMutation({
    onSuccess: () => { toast.success("Dispositivo excluído"); utils.devices.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = () => { setEditDevice(null); setForm({ ...emptyForm }); setDialogOpen(true); };
  const openEdit = (d: any) => {
    setEditDevice(d);
    setForm({ name: d.name, code: d.code, location: d.location ?? "", deviceType: d.deviceType, status: d.status });
    setDialogOpen(true);
  };
  const handleSubmit = () => {
    if (editDevice) updateMutation.mutate({ id: editDevice.id, ...form });
    else createMutation.mutate(form);
  };

  const filtered = useMemo(() => devices.filter((d: any) => {
    const matchSearch = !search || d.name.toLowerCase().includes(search.toLowerCase()) || d.code.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || d.status === statusFilter;
    return matchSearch && matchStatus;
  }), [devices, search, statusFilter]);

  const counts = useMemo(() => ({
    total:    devices.length,
    online:   devices.filter((d: any) => d.status === "online").length,
    offline:  devices.filter((d: any) => d.status === "offline").length,
    manut:    devices.filter((d: any) => d.status === "manutencao").length,
  }), [devices]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  function relativeTime(date?: Date | null) {
    if (!date) return "—";
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 2) return "agora";
    if (mins < 60) return `${mins} min atrás`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h atrás`;
    return `${Math.floor(hrs / 24)} dias atrás`;
  }

  return (
    <DashboardLayout>
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dispositivos</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Monitore e gerencie câmeras e pontos de acesso</p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs">
          <Plus size={13} /> Novo Dispositivo
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "TOTAL",      value: counts.total,   icon: MonitorCheck, color: "text-primary" },
          { label: "ONLINE",     value: counts.online,  icon: Wifi,         color: "text-emerald-400" },
          { label: "OFFLINE",    value: counts.offline, icon: WifiOff,      color: "text-red-400" },
          { label: "MANUTENÇÃO", value: counts.manut,   icon: Wrench,       color: "text-amber-400" },
        ].map((k) => (
          <div key={k.label} className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{k.label}</span>
              <k.icon size={15} className={k.color} />
            </div>
            <div className="text-2xl font-bold text-foreground tabular-nums">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-sm" />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
          <SelectTrigger className="h-8 text-sm w-32"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Status</SelectItem>
            <SelectItem value="online">Online</SelectItem>
            <SelectItem value="offline">Offline</SelectItem>
            <SelectItem value="manutencao">Manução</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 rounded" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={MonitorCheck} title="Nenhum dispositivo encontrado" description="Cadastre o primeiro dispositivo." action={{ label: "Novo Dispositivo", onClick: openCreate }} className="py-14" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                {["DISPOSITIVO", "CÓDIGO", "LOCALIZAÇÃO", "TIPO", "STATUS", "ÚLTIMA SINCRONIZAÇÃO", "AÇÕES"].map((h) => (
                  <TableHead key={h} className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{h}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d: any) => {
                const sc = STATUS_CONFIG[d.status] ?? STATUS_CONFIG.offline;
                const Icon = sc.icon;
                const dotCls = d.status === "online" ? "bg-emerald-400" : d.status === "offline" ? "bg-red-400" : "bg-amber-400";
                const syncCls = d.status === "offline" ? "text-red-400 font-medium" : "text-muted-foreground";
                return (
                  <TableRow key={d.id} className="border-border hover:bg-muted/20 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full shrink-0", dotCls)} />
                        <span className="text-sm font-medium text-foreground">{d.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-mono text-muted-foreground">{d.code}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.location ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{TYPE_LABELS[d.deviceType] ?? d.deviceType}</TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border", sc.cls)}>
                        <Icon className="h-2.5 w-2.5" /> {sc.label}
                      </span>
                    </TableCell>
                    <TableCell className={cn("text-xs", syncCls)}>{relativeTime(d.lastSyncAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(d)} className="p-1 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"><Eye size={13} /></button>
                        <button onClick={() => openEdit(d)} className="p-1 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"><Pencil size={13} /></button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editDevice ? "Editar Dispositivo" : "Novo Dispositivo"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Câmera Entrada Principal" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Código *</Label>
                <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CAM-001" />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo</Label>
                <Select value={form.deviceType} onValueChange={(v) => setForm({ ...form, deviceType: v as typeof form.deviceType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="camera">Câmera</SelectItem>
                    <SelectItem value="catraca">Catraca</SelectItem>
                    <SelectItem value="leitor">Leitor</SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Localização</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Portaria, Sala TI, etc." />
            </div>
            <div className="space-y-1.5">
              <Label>Status inicial</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as typeof form.status })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="offline">Offline</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={isPending}>
              {isPending ? "Salvando..." : editDevice ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir dispositivo?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível. O dispositivo e todas as suas permissões serão removidos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} className="bg-red-600 hover:bg-red-700">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </DashboardLayout>
  );
}
