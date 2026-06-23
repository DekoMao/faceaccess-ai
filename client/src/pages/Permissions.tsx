import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { KeyRound, Plus, Trash2, Clock } from "lucide-react";

const DAYS = [
  { value: "1", label: "Seg" }, { value: "2", label: "Ter" }, { value: "3", label: "Qua" },
  { value: "4", label: "Qui" }, { value: "5", label: "Sex" }, { value: "6", label: "Sáb" }, { value: "7", label: "Dom" },
];

const emptyForm = {
  appUserId: 0, deviceId: 0, validFrom: "", validUntil: "",
  allowedDays: ["1", "2", "3", "4", "5"],
  timeWindowStart: "00:00", timeWindowEnd: "23:59",
};

export default function Permissions() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const utils = trpc.useUtils();
  const { data: permissions = [], isLoading } = trpc.permissions.list.useQuery();
  const { data: users = [] } = trpc.appUsers.list.useQuery({ status: "ativo" });
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const createMutation = trpc.permissions.create.useMutation({
    onSuccess: () => { toast.success("Permissão criada"); utils.permissions.list.invalidate(); setDialogOpen(false); setForm({ ...emptyForm }); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.permissions.delete.useMutation({
    onSuccess: () => { toast.success("Permissão excluída"); utils.permissions.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const toggleDay = (day: string) => {
    setForm((f) => ({
      ...f,
      allowedDays: f.allowedDays.includes(day) ? f.allowedDays.filter((d) => d !== day) : [...f.allowedDays, day],
    }));
  };

  const handleSubmit = () => {
    if (!form.appUserId || !form.deviceId) { toast.error("Selecione usuário e dispositivo"); return; }
    createMutation.mutate({
      appUserId: form.appUserId,
      deviceId: form.deviceId,
      validFrom: form.validFrom || null,
      validUntil: form.validUntil || null,
      allowedDays: form.allowedDays.sort().join(","),
      timeWindowStart: form.timeWindowStart,
      timeWindowEnd: form.timeWindowEnd,
    });
  };

  const getUserName = (id: number | null) => users.find((u) => u.id === id)?.name ?? `#${id}`;
  const getDeviceName = (id: number | null) => devices.find((d) => d.id === id)?.name ?? `#${id}`;
  const formatDays = (days: string | null) => {
    if (!days) return "Todos";
    const nums = days.split(",");
    return nums.map((n) => DAYS.find((d) => d.value === n)?.label ?? n).join(", ");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <KeyRound className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Permissões</h1>
            <p className="text-sm text-muted-foreground">Associação de usuários a dispositivos com janela de horário</p>
          </div>
        </div>
        <Button onClick={() => { setForm({ ...emptyForm }); setDialogOpen(true); }} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Nova Permissão
        </Button>
      </div>

      <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="text-muted-foreground">Usuário</TableHead>
              <TableHead className="text-muted-foreground">Dispositivo</TableHead>
              <TableHead className="text-muted-foreground">Dias</TableHead>
              <TableHead className="text-muted-foreground">Horário</TableHead>
              <TableHead className="text-muted-foreground">Validade</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-right text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : permissions.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Nenhuma permissão cadastrada</TableCell></TableRow>
            ) : permissions.map((p) => (
              <TableRow key={p.id} className="border-border/50 hover:bg-accent/30">
                <TableCell className="font-medium text-foreground">{getUserName(p.appUserId)}</TableCell>
                <TableCell className="text-muted-foreground">{getDeviceName(p.deviceId)}</TableCell>
                <TableCell className="text-muted-foreground text-sm">{formatDays(p.allowedDays)}</TableCell>
                <TableCell>
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    {p.timeWindowStart} — {p.timeWindowEnd}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {p.validFrom ? new Date(p.validFrom).toLocaleDateString("pt-BR") : "—"} a {p.validUntil ? new Date(p.validUntil).toLocaleDateString("pt-BR") : "Sem limite"}
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${p.status === "ativo" ? "badge-online" : "badge-offline"}`}>
                    {p.status}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/20 hover:text-red-400" onClick={() => setDeleteId(p.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border/50 max-w-lg">
          <DialogHeader><DialogTitle>Nova Permissão</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Usuário *</Label>
                <Select value={form.appUserId ? form.appUserId.toString() : ""} onValueChange={(v) => setForm({ ...form, appUserId: Number(v) })}>
                  <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                  <SelectContent>{users.map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Dispositivo *</Label>
                <Select value={form.deviceId ? form.deviceId.toString() : ""} onValueChange={(v) => setForm({ ...form, deviceId: Number(v) })}>
                  <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
                  <SelectContent>{devices.map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            {/* Dias da semana */}
            <div className="space-y-2">
              <Label>Dias permitidos</Label>
              <div className="flex gap-2 flex-wrap">
                {DAYS.map((day) => (
                  <label key={day.value} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border cursor-pointer text-sm transition-colors ${form.allowedDays.includes(day.value) ? "border-primary/50 bg-primary/15 text-primary" : "border-border/50 text-muted-foreground hover:border-border"}`}>
                    <Checkbox checked={form.allowedDays.includes(day.value)} onCheckedChange={() => toggleDay(day.value)} className="w-3.5 h-3.5" />
                    {day.label}
                  </label>
                ))}
              </div>
            </div>

            {/* Janela de horário */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Horário início</Label>
                <Input type="time" value={form.timeWindowStart} onChange={(e) => setForm({ ...form, timeWindowStart: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Horário fim</Label>
                <Input type="time" value={form.timeWindowEnd} onChange={(e) => setForm({ ...form, timeWindowEnd: e.target.value })} />
              </div>
            </div>

            {/* Validade */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Válido a partir de</Label>
                <Input type="datetime-local" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Válido até</Label>
                <Input type="datetime-local" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending} className="bg-primary text-primary-foreground">Criar Permissão</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir permissão?</AlertDialogTitle>
            <AlertDialogDescription>O usuário perderá acesso ao dispositivo associado.</AlertDialogDescription>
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
