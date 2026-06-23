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
import { Cpu, Plus, Search, Wifi, WifiOff, Wrench, MoreHorizontal, Edit2, Trash2, MapPin, Activity } from "lucide-react";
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

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dispositivos</h1>
          <p className="text-sm text-muted-foreground">Câmeras, catracas e leitores de controle de acesso</p>
        </div>
        <Button onClick={openCreate} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Novo Dispositivo
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard label="Total"      value={counts.total}   icon={Cpu}     cls="border-border bg-card text-foreground" />
        <SummaryCard label="Online"     value={counts.online}  icon={Wifi}    cls="border-emerald-500/30 bg-emerald-500/10 text-emerald-400" />
        <SummaryCard label="Offline"    value={counts.offline} icon={WifiOff} cls="border-border bg-muted/50 text-muted-foreground" />
        <SummaryCard label="Manutenção" value={counts.manut}   icon={Wrench}  cls="border-amber-500/30 bg-amber-500/10 text-amber-400" />
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome ou código..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
          {(["all", "online", "offline", "manutencao"] as const).map((v) => (
            <button key={v} onClick={() => setStatusFilter(v)} className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              statusFilter === v ? "bg-card text-foreground shadow-sm border border-border" : "text-muted-foreground hover:text-foreground"
            )}>
              {v === "all" ? "Todos" : v === "manutencao" ? "Manutenção" : v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Cpu} title="Nenhum dispositivo encontrado" description={search ? `Nenhum resultado para "${search}".` : "Cadastre o primeiro dispositivo."} action={{ label: "Novo Dispositivo", onClick: openCreate }} className="py-16" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs font-semibold text-muted-foreground">Dispositivo</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden sm:table-cell">Código</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden md:table-cell">Tipo</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden lg:table-cell">Localização</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Status</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden md:table-cell">Último Acesso</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d: any) => {
                const sc = STATUS_CONFIG[d.status] ?? STATUS_CONFIG.offline;
                const Icon = sc.icon;
                return (
                  <TableRow key={d.id} className="border-border hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 border",
                          d.status === "online" ? "bg-emerald-500/15 border-emerald-500/30" : "bg-muted border-border"
                        )}>
                          <Cpu className={cn("h-4 w-4", d.status === "online" ? "text-emerald-400" : "text-muted-foreground")} />
                        </div>
                        <p className="text-sm font-medium text-foreground">{d.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground hidden sm:table-cell">{d.code}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline" className="text-xs">{TYPE_LABELS[d.deviceType] ?? d.deviceType}</Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {d.location ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" /> {d.location}
                        </span>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border", sc.cls)}>
                        <Icon className="h-3 w-3" /> {sc.label}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {d.lastSeenAt ? (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Activity className="h-3 w-3" />
                          {new Date(d.lastSeenAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      ) : <span className="text-xs text-muted-foreground">Nunca</span>}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onClick={() => openEdit(d)} className="gap-2 text-xs"><Edit2 className="h-3.5 w-3.5" /> Editar</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setDeleteId(d.id)} className="gap-2 text-xs text-red-400 focus:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Excluir</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
  );
}
