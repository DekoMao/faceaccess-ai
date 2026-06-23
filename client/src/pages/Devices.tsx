import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Cpu, Plus, Pencil, Trash2, Wifi, WifiOff, Wrench } from "lucide-react";

const emptyForm = { name: "", code: "", location: "", deviceType: "camera" as "camera" | "catraca" | "leitor" | "outro", status: "offline" as "online" | "offline" | "manutencao" };

export default function Devices() {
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

  const statusIcon = (s: string) => {
    if (s === "online") return <Wifi className="w-3.5 h-3.5" />;
    if (s === "manutencao") return <Wrench className="w-3.5 h-3.5" />;
    return <WifiOff className="w-3.5 h-3.5" />;
  };
  const statusClass = (s: string) => s === "online" ? "badge-online" : s === "manutencao" ? "badge-manutencao" : "badge-offline";
  const typeLabel: Record<string, string> = { camera: "Câmera", catraca: "Catraca", leitor: "Leitor", outro: "Outro" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Dispositivos</h1>
            <p className="text-sm text-muted-foreground">Câmeras, catracas e leitores faciais</p>
          </div>
        </div>
        <Button onClick={openCreate} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Novo Dispositivo
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total", value: devices.length, color: "text-foreground" },
          { label: "Online", value: devices.filter((d) => d.status === "online").length, color: "text-emerald-400" },
          { label: "Offline", value: devices.filter((d) => d.status === "offline").length, color: "text-red-400" },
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
              <TableHead className="text-muted-foreground">Nome</TableHead>
              <TableHead className="text-muted-foreground">Código</TableHead>
              <TableHead className="text-muted-foreground">Local</TableHead>
              <TableHead className="text-muted-foreground">Tipo</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Última Sync</TableHead>
              <TableHead className="text-right text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : devices.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Nenhum dispositivo cadastrado</TableCell></TableRow>
            ) : devices.map((d) => (
              <TableRow key={d.id} className="border-border/50 hover:bg-accent/30">
                <TableCell className="font-medium text-foreground">{d.name}</TableCell>
                <TableCell className="font-mono text-sm text-muted-foreground">{d.code}</TableCell>
                <TableCell className="text-muted-foreground">{d.location ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{typeLabel[d.deviceType] ?? d.deviceType}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${statusClass(d.status)}`}>
                    {statusIcon(d.status)} {d.status}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {d.lastSyncAt ? new Date(d.lastSyncAt).toLocaleString("pt-BR") : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-accent" onClick={() => openEdit(d)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/20 hover:text-red-400" onClick={() => setDeleteId(d.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border/50">
          <DialogHeader><DialogTitle>{editDevice ? "Editar Dispositivo" : "Novo Dispositivo"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Nome *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Câmera Entrada Principal" />
              </div>
              <div className="space-y-1.5">
                <Label>Código único *</Label>
                <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CAM-001" className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Local</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Recepção" />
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
              {editDevice && (
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as typeof form.status })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="offline">Offline</SelectItem>
                      <SelectItem value="manutencao">Manutenção</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} className="bg-primary text-primary-foreground">
              {editDevice ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir dispositivo?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} className="bg-destructive text-white">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
