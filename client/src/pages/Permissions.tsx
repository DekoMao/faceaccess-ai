import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Plus, Copy, Pencil, Trash2, Key } from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const DAYS = [
  { v: "1", short: "Seg" }, { v: "2", short: "Ter" }, { v: "3", short: "Qua" },
  { v: "4", short: "Qui" }, { v: "5", short: "Sex" }, { v: "6", short: "Sáb" }, { v: "7", short: "Dom" },
];

function formatDays(days: string | null | undefined): string {
  if (!days) return "—";
  const arr = days.split(",").map((d) => d.trim()).filter(Boolean);
  const sorted = arr.sort();
  if (sorted.join(",") === "1,2,3,4,5") return "Seg a Sex";
  if (sorted.join(",") === "1,2,3,4,5,6") return "Seg a Sáb";
  if (sorted.join(",") === "1,2,3,4,5,6,7") return "Todos os dias";
  if (sorted.join(",") === "6,7") return "Fim de semana";
  return arr.map((d) => DAYS.find((x) => x.v === d)?.short ?? d).join(", ");
}

function formatRule(p: any): string {
  const days = formatDays(p.allowedDays);
  const start = p.timeWindowStart ?? "00:00";
  const end = p.timeWindowEnd ?? "23:59";
  return `${days}, ${start}–${end}`;
}

function formatValidity(p: any): string {
  if (!p.validUntil) return "Sem vencimento";
  return new Date(p.validUntil).toLocaleDateString("pt-BR");
}

const AVATAR_COLORS = [
  "bg-cyan-500", "bg-blue-500", "bg-purple-500", "bg-emerald-500",
  "bg-orange-500", "bg-pink-500", "bg-indigo-500", "bg-teal-500",
];
function avatarColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}
function initials(name: string): string {
  const p = name.trim().split(" ").filter(Boolean);
  if (!p.length) return "?";
  if (p.length === 1) return p[0].slice(0, 2).toUpperCase();
  return (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

// ─── DaySelector ──────────────────────────────────────────────────────────────
function DaySelector({ selected, onChange }: { selected: string[]; onChange: (d: string[]) => void }) {
  const toggle = (v: string) =>
    onChange(selected.includes(v) ? selected.filter((d) => d !== v) : [...selected, v]);
  return (
    <div className="flex gap-1.5">
      {DAYS.map((d) => {
        const active = selected.includes(d.v);
        return (
          <button key={d.v} type="button" onClick={() => toggle(d.v)}
            className={cn("h-8 w-8 rounded-lg text-[10px] font-bold border-2 transition-all",
              active ? "bg-primary border-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50"
            )}>
            {d.short}
          </button>
        );
      })}
    </div>
  );
}

// ─── Form ─────────────────────────────────────────────────────────────────────
const emptyForm = {
  appUserId: 0, deviceId: 0,
  allowedDays: ["1", "2", "3", "4", "5"],
  timeWindowStart: "08:00", timeWindowEnd: "18:00",
  validUntil: "",
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Permissions() {
  const [showDialog, setShowDialog] = useState(false);
  const [editPerm, setEditPerm] = useState<any | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const utils = trpc.useUtils();

  const { data: permissions = [], isLoading } = trpc.permissions.list.useQuery();
  const { data: users = [] } = trpc.appUsers.list.useQuery({});
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const createMutation = trpc.permissions.create.useMutation({
    onSuccess: () => { toast.success("Permissão criada"); utils.permissions.list.invalidate(); setShowDialog(false); setForm({ ...emptyForm }); },
    onError: (e) => toast.error(e.message),
  });
  const updateMutation = trpc.permissions.update.useMutation({
    onSuccess: () => { toast.success("Permissão atualizada"); utils.permissions.list.invalidate(); setShowDialog(false); setEditPerm(null); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.permissions.delete.useMutation({
    onSuccess: () => { toast.success("Permissão removida"); utils.permissions.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const permList = Array.isArray(permissions) ? permissions : [];
  const userList = Array.isArray(users) ? users : [];
  const deviceList = Array.isArray(devices) ? devices : [];

  const getUserName = (id: number) => (userList as any[]).find((u) => u.id === id)?.name ?? `Usuário #${id}`;
  const getDeviceName = (id: number) => (deviceList as any[]).find((d) => d.id === id)?.name ?? `Dispositivo #${id}`;

  function openCreate() { setEditPerm(null); setForm({ ...emptyForm }); setShowDialog(true); }
  function openEdit(p: any) {
    setEditPerm(p);
    setForm({
      appUserId: p.appUserId, deviceId: p.deviceId,
      allowedDays: p.allowedDays ? p.allowedDays.split(",") : ["1","2","3","4","5"],
      timeWindowStart: p.timeWindowStart ?? "08:00",
      timeWindowEnd: p.timeWindowEnd ?? "18:00",
      validUntil: p.validUntil ? new Date(p.validUntil).toISOString().slice(0, 10) : "",
    });
    setShowDialog(true);
  }
  function duplicate(p: any) {
    setEditPerm(null);
    setForm({
      appUserId: p.appUserId, deviceId: p.deviceId,
      allowedDays: p.allowedDays ? p.allowedDays.split(",") : ["1","2","3","4","5"],
      timeWindowStart: p.timeWindowStart ?? "08:00",
      timeWindowEnd: p.timeWindowEnd ?? "18:00",
      validUntil: "",
    });
    setShowDialog(true);
  }

  function handleSave() {
    if (!form.appUserId || !form.deviceId) { toast.error("Selecione usuário e dispositivo"); return; }
    if (!form.allowedDays.length) { toast.error("Selecione ao menos um dia"); return; }
    const payload = {
      appUserId: form.appUserId, deviceId: form.deviceId,
      allowedDays: form.allowedDays.sort().join(","),
      timeWindowStart: form.timeWindowStart,
      timeWindowEnd: form.timeWindowEnd,
      validUntil: form.validUntil || null,
    };
    if (editPerm) updateMutation.mutate({ id: editPerm.id, ...payload });
    else createMutation.mutate(payload);
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <DashboardLayout>
      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Permissões</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Controle de acesso por usuário, dispositivo, dias e horário</p>
          </div>
          <Button size="sm" onClick={openCreate} className="gap-1.5 text-xs">
            <Plus size={13} /> Nova Permissão
          </Button>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 rounded" />)}</div>
          ) : permList.length === 0 ? (
            <div className="py-16 flex flex-col items-center gap-3 text-muted-foreground">
              <Key size={32} className="opacity-30" />
              <p className="text-sm">Nenhuma permissão cadastrada</p>
              <Button size="sm" variant="outline" onClick={openCreate}>Nova Permissão</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  {["USUÁRIO", "DISPOSITIVO", "REGRA DE ACESSO", "VALIDADE", "STATUS", "AÇÕES"].map((h) => (
                    <TableHead key={h} className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-3">{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {permList.map((p: any) => {
                  const userName = getUserName(p.appUserId);
                  const deviceName = getDeviceName(p.deviceId);
                  const isActive = p.status === "ativo";
                  return (
                    <TableRow key={p.id} className="border-border hover:bg-muted/20 transition-colors">
                      {/* Usuário */}
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0", avatarColor(userName))}>
                            {initials(userName)}
                          </div>
                          <span className="text-sm font-medium text-foreground">{userName}</span>
                        </div>
                      </TableCell>
                      {/* Dispositivo */}
                      <TableCell className="text-sm text-primary/80">{deviceName}</TableCell>
                      {/* Regra */}
                      <TableCell className="text-sm font-medium text-foreground">{formatRule(p)}</TableCell>
                      {/* Validade */}
                      <TableCell className="text-xs text-muted-foreground">{formatValidity(p)}</TableCell>
                      {/* Status */}
                      <TableCell>
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            ● Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground border border-border">
                            ○ Inativo
                          </span>
                        )}
                      </TableCell>
                      {/* Ações */}
                      <TableCell>
                        <div className="flex items-center gap-0.5">
                          <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors" title="Editar">
                            <Pencil size={12} />
                          </button>
                          <button onClick={() => duplicate(p)} className="p-1.5 rounded hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors" title="Duplicar">
                            <Copy size={12} />
                          </button>
                          <button onClick={() => setDeleteId(p.id)} className="p-1.5 rounded hover:bg-muted/50 text-muted-foreground hover:text-red-400 transition-colors" title="Excluir">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={(o) => { if (!o) { setShowDialog(false); setEditPerm(null); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editPerm ? "Editar Permissão" : "Nova Permissão"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Usuário *</Label>
              <Select value={form.appUserId ? form.appUserId.toString() : ""} onValueChange={(v) => setForm({ ...form, appUserId: Number(v) })}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Selecione um usuário..." /></SelectTrigger>
                <SelectContent>
                  {(userList as any[]).map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dispositivo *</Label>
              <Select value={form.deviceId ? form.deviceId.toString() : ""} onValueChange={(v) => setForm({ ...form, deviceId: Number(v) })}>
                <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Selecione um dispositivo..." /></SelectTrigger>
                <SelectContent>
                  {(deviceList as any[]).map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dias permitidos</Label>
              <DaySelector selected={form.allowedDays} onChange={(d) => setForm({ ...form, allowedDays: d })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Início</Label>
                <Input type="time" value={form.timeWindowStart} onChange={(e) => setForm({ ...form, timeWindowStart: e.target.value })} className="h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Fim</Label>
                <Input type="time" value={form.timeWindowEnd} onChange={(e) => setForm({ ...form, timeWindowEnd: e.target.value })} className="h-8 text-sm" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Válido até (opcional)</Label>
              <Input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className="h-8 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => { setShowDialog(false); setEditPerm(null); }}>Cancelar</Button>
              <Button size="sm" onClick={handleSave} disabled={isPending}>{isPending ? "Salvando..." : "Salvar"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover permissão?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} className="bg-red-600 hover:bg-red-700">Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
