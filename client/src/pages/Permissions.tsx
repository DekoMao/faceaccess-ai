import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { KeyRound, Plus, Trash2, Clock, Search, CheckCircle2, AlertCircle, User, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Constants ────────────────────────────────────────────────────────────────
const DAYS = [
  { value: "1", label: "Seg", full: "Segunda" },
  { value: "2", label: "Ter", full: "Terça" },
  { value: "3", label: "Qua", full: "Quarta" },
  { value: "4", label: "Qui", full: "Quinta" },
  { value: "5", label: "Sex", full: "Sexta" },
  { value: "6", label: "Sáb", full: "Sábado" },
  { value: "7", label: "Dom", full: "Domingo" },
];

const emptyForm = {
  appUserId: 0, deviceId: 0,
  validFrom: "", validUntil: "",
  allowedDays: ["1", "2", "3", "4", "5"],
  timeWindowStart: "08:00", timeWindowEnd: "18:00",
};

const WIZARD_STEPS = ["Usuário", "Dispositivo", "Janela de Acesso", "Revisão"];

// ─── DaySelector ──────────────────────────────────────────────────────────────
function DaySelector({ selected, onChange }: { selected: string[]; onChange: (days: string[]) => void }) {
  const toggle = (v: string) =>
    onChange(selected.includes(v) ? selected.filter((d) => d !== v) : [...selected, v]);

  return (
    <div className="space-y-2">
      <Label className="text-xs">Dias permitidos</Label>
      <div className="flex gap-1.5 flex-wrap">
        {DAYS.map((d) => {
          const active = selected.includes(d.value);
          return (
            <button
              key={d.value}
              type="button"
              onClick={() => toggle(d.value)}
              className={cn(
                "h-9 w-9 rounded-lg text-xs font-bold border-2 transition-all",
                active
                  ? "bg-primary border-primary text-primary-foreground shadow-sm"
                  : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
              )}
            >
              {d.label}
            </button>
          );
        })}
      </div>
      {selected.length === 0 && (
        <p className="text-xs text-amber-400 flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> Selecione ao menos um dia.
        </p>
      )}
    </div>
  );
}

// ─── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 mb-6">
      {WIZARD_STEPS.map((label, i) => (
        <div key={i} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <div className={cn(
              "h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
              i < current   ? "bg-primary border-primary text-primary-foreground" :
              i === current ? "border-primary text-primary bg-primary/10" :
                              "border-muted-foreground/30 text-muted-foreground"
            )}>
              {i < current ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn("text-[10px] font-medium whitespace-nowrap",
              i === current ? "text-primary" : "text-muted-foreground"
            )}>{label}</span>
          </div>
          {i < WIZARD_STEPS.length - 1 && (
            <div className={cn("flex-1 h-0.5 mx-1 mb-4 transition-all", i < current ? "bg-primary" : "bg-muted")} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Permissions() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [step, setStep] = useState(0);

  const utils = trpc.useUtils();
  const { data: permissions = [], isLoading } = trpc.permissions.list.useQuery();
  const { data: users = [] } = trpc.appUsers.list.useQuery({ status: "ativo" });
  const { data: devices = [] } = trpc.devices.list.useQuery();

  const createMutation = trpc.permissions.create.useMutation({
    onSuccess: () => {
      toast.success("Permissão criada com sucesso");
      utils.permissions.list.invalidate();
      setDialogOpen(false); setForm({ ...emptyForm }); setStep(0);
    },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.permissions.delete.useMutation({
    onSuccess: () => { toast.success("Permissão excluída"); utils.permissions.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const handleSubmit = () => {
    if (!form.appUserId || !form.deviceId) { toast.error("Selecione usuário e dispositivo"); return; }
    if (form.allowedDays.length === 0) { toast.error("Selecione ao menos um dia"); return; }
    createMutation.mutate({
      appUserId: form.appUserId, deviceId: form.deviceId,
      validFrom: form.validFrom || null, validUntil: form.validUntil || null,
      allowedDays: form.allowedDays.sort().join(","),
      timeWindowStart: form.timeWindowStart, timeWindowEnd: form.timeWindowEnd,
    });
  };

  const canAdvance = () => {
    if (step === 0) return form.appUserId > 0;
    if (step === 1) return form.deviceId > 0;
    if (step === 2) return form.allowedDays.length > 0;
    return true;
  };

  const getUserName = (id: number | null) => users.find((u) => u.id === id)?.name ?? `#${id}`;
  const getDeviceName = (id: number | null) => (devices as any[]).find((d) => d.id === id)?.name ?? `#${id}`;
  const formatDays = (days: string | null) => {
    if (!days) return "Todos";
    return days.split(",").map((n) => DAYS.find((d) => d.value === n)?.label ?? n).join(", ");
  };
  const isActive = (p: any) => {
    const now = new Date();
    if (p.validFrom && new Date(p.validFrom) > now) return false;
    if (p.validUntil && new Date(p.validUntil) < now) return false;
    return true;
  };

  const filtered = useMemo(() => permissions.filter((p: any) =>
    !search ||
    getUserName(p.appUserId).toLowerCase().includes(search.toLowerCase()) ||
    getDeviceName(p.deviceId).toLowerCase().includes(search.toLowerCase())
  ), [permissions, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Permissões</h1>
          <p className="text-sm text-muted-foreground">Associação de usuários a dispositivos com janelas de acesso</p>
        </div>
        <Button onClick={() => { setForm({ ...emptyForm }); setStep(0); setDialogOpen(true); }} className="gap-2 self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Nova Permissão
        </Button>
      </div>

      {/* Stats */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="gap-1.5 text-xs"><KeyRound className="h-3 w-3 text-primary" />{permissions.length} permissões</Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-emerald-400 border-emerald-500/30">
          <CheckCircle2 className="h-3 w-3" />{permissions.filter(isActive).length} ativas
        </Badge>
        <Badge variant="outline" className="gap-1.5 text-xs text-muted-foreground">
          <AlertCircle className="h-3 w-3" />{permissions.filter((p: any) => !isActive(p)).length} expiradas
        </Badge>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por usuário ou dispositivo..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={KeyRound} title="Nenhuma permissão encontrada" description={search ? `Nenhum resultado para "${search}".` : "Crie a primeira permissão de acesso."} action={{ label: "Nova Permissão", onClick: () => setDialogOpen(true) }} className="py-16" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs font-semibold text-muted-foreground">Usuário</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Dispositivo</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden md:table-cell">Dias</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden sm:table-cell">Horário</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden lg:table-cell">Validade</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p: any) => {
                const active = isActive(p);
                return (
                  <TableRow key={p.id} className="border-border hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center flex-shrink-0">
                          <User className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <span className="text-sm font-medium text-foreground">{getUserName(p.appUserId)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Cpu className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm text-foreground">{getDeviceName(p.deviceId)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="text-xs text-muted-foreground">{formatDays(p.allowedDays)}</span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {p.timeWindowStart ?? "00:00"} – {p.timeWindowEnd ?? "23:59"}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="text-xs text-muted-foreground">
                        {p.validFrom ? new Date(p.validFrom).toLocaleDateString("pt-BR") : "—"} até {p.validUntil ? new Date(p.validUntil).toLocaleDateString("pt-BR") : "Sem limite"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-xs gap-1",
                        active ? "text-emerald-400 border-emerald-500/30" : "text-muted-foreground border-border"
                      )}>
                        {active ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {active ? "Ativa" : "Expirada"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-red-500/20 hover:text-red-400" onClick={() => setDeleteId(p.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Wizard Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (!v) setStep(0); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova Permissão de Acesso</DialogTitle>
          </DialogHeader>
          <StepIndicator current={step} />

          <div className="space-y-4">
            {/* Step 0 — Usuário */}
            {step === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Selecione o usuário que receberá a permissão:</p>
                <div className="space-y-1.5">
                  <Label>Usuário *</Label>
                  <Select value={form.appUserId ? form.appUserId.toString() : ""} onValueChange={(v) => setForm({ ...form, appUserId: Number(v) })}>
                    <SelectTrigger><SelectValue placeholder="Selecione um usuário" /></SelectTrigger>
                    <SelectContent>
                      {users.map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {form.appUserId > 0 && (
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{getUserName(form.appUserId)}</p>
                      <p className="text-xs text-muted-foreground">Usuário selecionado</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step 1 — Dispositivo */}
            {step === 1 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Selecione o dispositivo de acesso:</p>
                <div className="space-y-1.5">
                  <Label>Dispositivo *</Label>
                  <Select value={form.deviceId ? form.deviceId.toString() : ""} onValueChange={(v) => setForm({ ...form, deviceId: Number(v) })}>
                    <SelectTrigger><SelectValue placeholder="Selecione um dispositivo" /></SelectTrigger>
                    <SelectContent>
                      {(devices as any[]).map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 2 — Janela de Acesso */}
            {step === 2 && (
              <div className="space-y-4">
                <DaySelector selected={form.allowedDays} onChange={(days) => setForm({ ...form, allowedDays: days })} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Hora início</Label>
                    <Input type="time" value={form.timeWindowStart} onChange={(e) => setForm({ ...form, timeWindowStart: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Hora fim</Label>
                    <Input type="time" value={form.timeWindowEnd} onChange={(e) => setForm({ ...form, timeWindowEnd: e.target.value })} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Válido a partir de</Label>
                    <Input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Válido até</Label>
                    <Input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
                  </div>
                </div>
                {form.timeWindowStart >= form.timeWindowEnd && (
                  <p className="text-xs text-amber-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> O horário de início deve ser anterior ao horário de fim.
                  </p>
                )}
              </div>
            )}

            {/* Step 3 — Revisão */}
            {step === 3 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Revise a permissão antes de criar:</p>
                <div className="rounded-lg border border-border bg-muted/30 divide-y divide-border">
                  {[
                    { label: "Usuário",    value: getUserName(form.appUserId) },
                    { label: "Dispositivo", value: getDeviceName(form.deviceId) },
                    { label: "Dias",       value: form.allowedDays.map((n) => DAYS.find((d) => d.value === n)?.label ?? n).join(", ") },
                    { label: "Horário",    value: `${form.timeWindowStart} – ${form.timeWindowEnd}` },
                    { label: "Validade",   value: `${form.validFrom || "Imediato"} até ${form.validUntil || "Sem limite"}` },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between px-4 py-2.5 text-sm">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-medium text-foreground">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="flex-row justify-between gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => step > 0 ? setStep((s) => s - 1) : setDialogOpen(false)}>
              {step === 0 ? "Cancelar" : "Voltar"}
            </Button>
            {step < WIZARD_STEPS.length - 1 ? (
              <Button type="button" onClick={() => { if (canAdvance()) setStep((s) => s + 1); else toast.error("Preencha os campos obrigatórios."); }}>
                Próximo
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={createMutation.isPending}>
                {createMutation.isPending ? "Criando..." : "Criar Permissão"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir permissão?</AlertDialogTitle>
            <AlertDialogDescription>O usuário perderá o acesso ao dispositivo imediatamente.</AlertDialogDescription>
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
