import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Plus, Search, Users as UsersIcon, ShieldCheck, AlertCircle,
  CheckCircle2, XCircle, UserCheck, Edit2, Trash2, MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";
import DashboardLayout from "@/components/DashboardLayout";

const AVATAR_COLORS = [
  "bg-cyan-500", "bg-blue-500", "bg-violet-500", "bg-emerald-500",
  "bg-rose-500", "bg-amber-500", "bg-pink-500", "bg-indigo-500",
];
function getAvatarColor(name?: string | null) {
  if (!name) return AVATAR_COLORS[0];
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}
function getInitials(name?: string | null) {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).slice(0, 2).map((n) => n[0]).join("").toUpperCase();
}

// ─── Types ────────────────────────────────────────────────────────────────────
type AppUser = {
  id: number; name: string; email: string | null; employeeCode: string | null;
  department: string | null; jobRole: string | null; accessRole: "Admin" | "Operador" | "Auditor";
  status: "ativo" | "inativo"; consentAccepted: boolean; consentAcceptedAt: Date | null;
  notes: string | null; createdAt: Date; updatedAt: Date;
};

const emptyForm = {
  name: "", email: "", employeeCode: "", department: "", jobRole: "",
  accessRole: "Operador" as "Admin" | "Operador" | "Auditor",
  status: "ativo" as "ativo" | "inativo", consentAccepted: false, notes: "",
};

// ─── Step Indicator ───────────────────────────────────────────────────────────
const STEPS = ["Dados Pessoais", "Acesso", "LGPD", "Revisão"];

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 mb-6">
      {STEPS.map((label, i) => (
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
            <span className={cn(
              "text-[10px] font-medium whitespace-nowrap",
              i === current ? "text-primary" : "text-muted-foreground"
            )}>{label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={cn("flex-1 h-0.5 mx-1 mb-4 transition-all", i < current ? "bg-primary" : "bg-muted")} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Role badge ───────────────────────────────────────────────────────────────
const roleColors: Record<string, string> = {
  Admin:    "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  Operador: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Auditor:  "bg-violet-500/15 text-violet-400 border-violet-500/30",
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Users() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "ativo" | "inativo">("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editUser, setEditUser] = useState<AppUser | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [step, setStep] = useState(0);

  const utils = trpc.useUtils();
  const { data: users = [], isLoading } = trpc.appUsers.list.useQuery({
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const createMutation = trpc.appUsers.create.useMutation({
    onSuccess: () => { toast.success("Usuário cadastrado com sucesso"); utils.appUsers.list.invalidate(); setDialogOpen(false); setForm({ ...emptyForm }); setStep(0); },
    onError: (e) => toast.error(e.message),
  });
  const updateMutation = trpc.appUsers.update.useMutation({
    onSuccess: () => { toast.success("Usuário atualizado"); utils.appUsers.list.invalidate(); setDialogOpen(false); setEditUser(null); setStep(0); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.appUsers.delete.useMutation({
    onSuccess: () => { toast.success("Usuário excluído"); utils.appUsers.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = () => { setEditUser(null); setForm({ ...emptyForm }); setStep(0); setDialogOpen(true); };
  const openEdit = (u: AppUser) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email ?? "", employeeCode: u.employeeCode ?? "", department: u.department ?? "", jobRole: u.jobRole ?? "", accessRole: u.accessRole, status: u.status, consentAccepted: u.consentAccepted, notes: u.notes ?? "" });
    setStep(0);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editUser) updateMutation.mutate({ id: editUser.id, ...form });
    else createMutation.mutate(form);
  };

  const canAdvance = () => {
    if (step === 0) return form.name.trim().length >= 2 && form.email.includes("@");
    if (step === 2) return form.consentAccepted;
    return true;
  };

  const filtered = useMemo(() => users.filter((u) =>
    !search ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (u.employeeCode ?? "").toLowerCase().includes(search.toLowerCase())
  ), [users, search]);

  const isPending = createMutation.isPending || updateMutation.isPending;

  const total = users.length;
  const active = users.filter((u) => u.status === "ativo").length;
  const inactive = users.filter((u) => u.status === "inativo").length;
  const noLgpd = users.filter((u) => !u.consentAccepted).length;

  return (
    <DashboardLayout>
    <div className="p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Usuários</h1>
          <p className="text-sm text-muted-foreground">Cadastro de pessoas autorizadas no sistema</p>
        </div>
        <Button onClick={openCreate} size="sm" className="gap-1.5 text-xs self-start sm:self-auto">
          <Plus className="h-3.5 w-3.5" /> Novo Usuário
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "TOTAL", value: total, icon: UsersIcon, color: "text-primary" },
          { label: "ATIVOS", value: active, icon: UserCheck, color: "text-emerald-400" },
          { label: "INATIVOS", value: inactive, icon: XCircle, color: "text-muted-foreground" },
          { label: "SEM CONSENTIMENTO LGPD", value: noLgpd, icon: AlertCircle, color: "text-amber-400" },
        ].map((k) => (
          <div key={k.label} className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{k.label}</span>
              <k.icon size={16} className={k.color} />
            </div>
            <div className="text-2xl font-bold text-foreground tabular-nums">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome, e-mail ou matrícula..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
          {(["all", "ativo", "inativo"] as const).map((v) => (
            <button key={v} onClick={() => setStatusFilter(v)} className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
              statusFilter === v ? "bg-card text-foreground shadow-sm border border-border" : "text-muted-foreground hover:text-foreground"
            )}>
              {v === "all" ? "Todos" : v === "ativo" ? "Ativos" : "Inativos"}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={UsersIcon} title="Nenhum usuário encontrado" description={search ? `Nenhum resultado para "${search}".` : "Cadastre o primeiro usuário."} action={{ label: "Novo Usuário", onClick: openCreate }} className="py-16" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-xs font-semibold text-muted-foreground">Nome</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Departamento</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Papel</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Status</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground hidden lg:table-cell">LGPD</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => (
                <TableRow key={u.id} className="border-border hover:bg-muted/30 transition-colors">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className={cn("h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-white", getAvatarColor(u.name))}>
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{u.name}</p>
                        {u.email && <p className="text-xs text-muted-foreground">{u.email}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{u.department ?? "—"}</TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", roleColors[u.accessRole] ?? "")}>
                      {u.accessRole}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border",
                      u.status === "ativo" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-muted text-muted-foreground border-border"
                    )}>
                      {u.status === "ativo" ? "Ativo" : "Inativo"}
                    </span>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {u.consentAccepted ? (
                      <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/30 gap-1"><CheckCircle2 className="h-3 w-3" /> Aceito</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-amber-400 border-amber-500/30 gap-1"><AlertCircle className="h-3 w-3" /> Pendente</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={() => openEdit(u as AppUser)} className="gap-2 text-xs"><Edit2 className="h-3.5 w-3.5" /> Editar</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setDeleteId(u.id)} className="gap-2 text-xs text-red-400 focus:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Excluir</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Wizard Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (!v) setStep(0); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editUser ? "Editar Usuário" : "Novo Usuário"}</DialogTitle>
          </DialogHeader>

          <StepIndicator current={step} />

          <div className="space-y-4">
            {/* Step 0 — Dados Pessoais */}
            {step === 0 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Nome completo *</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="João da Silva" />
                </div>
                <div className="space-y-1.5">
                  <Label>E-mail *</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="joao@empresa.com" />
                </div>
                <div className="space-y-1.5">
                  <Label>Matrícula / Documento</Label>
                  <Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="EMP001" />
                </div>
              </div>
            )}

            {/* Step 1 — Acesso */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Departamento</Label>
                    <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="TI" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Cargo</Label>
                    <Input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} placeholder="Analista" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Papel de acesso</Label>
                    <Select value={form.accessRole} onValueChange={(v) => setForm({ ...form, accessRole: v as typeof form.accessRole })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="Operador">Operador</SelectItem>
                        <SelectItem value="Auditor">Auditor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as typeof form.status })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ativo">Ativo</SelectItem>
                        <SelectItem value="inativo">Inativo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Observações</Label>
                  <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Informações adicionais..." rows={3} />
                </div>
              </div>
            )}

            {/* Step 2 — LGPD */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 p-4 space-y-2">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">Consentimento LGPD</p>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), os dados biométricos coletados serão utilizados exclusivamente para controle de acesso e segurança. O titular tem direito ao acesso, correção e exclusão dos seus dados a qualquer momento.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">Consentimento obtido *</p>
                    <p className="text-xs text-muted-foreground">O titular autorizou o tratamento de dados biométricos</p>
                  </div>
                  <Switch checked={form.consentAccepted} onCheckedChange={(v) => setForm({ ...form, consentAccepted: v })} />
                </div>
                {!form.consentAccepted && (
                  <p className="text-xs text-amber-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> O consentimento LGPD é obrigatório para prosseguir.
                  </p>
                )}
              </div>
            )}

            {/* Step 3 — Revisão */}
            {step === 3 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Revise os dados antes de salvar:</p>
                <div className="rounded-lg border border-border bg-muted/30 divide-y divide-border">
                  {[
                    { label: "Nome", value: form.name },
                    { label: "E-mail", value: form.email || "—" },
                    { label: "Matrícula", value: form.employeeCode || "—" },
                    { label: "Departamento", value: form.department || "—" },
                    { label: "Cargo", value: form.jobRole || "—" },
                    { label: "Papel", value: form.accessRole },
                    { label: "Status", value: form.status },
                    { label: "Consentimento LGPD", value: form.consentAccepted ? "✓ Aceito" : "✗ Não aceito" },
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
            <Button type="button" variant="outline" onClick={() => step > 0 ? setStep(s => s - 1) : setDialogOpen(false)}>
              {step === 0 ? "Cancelar" : "Voltar"}
            </Button>
            {step < STEPS.length - 1 ? (
              <Button type="button" onClick={() => { if (canAdvance()) setStep(s => s + 1); else toast.error("Preencha os campos obrigatórios."); }}>
                Próximo
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={isPending}>
                {isPending ? "Salvando..." : editUser ? "Salvar Alterações" : "Criar Usuário"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível. O usuário e todos os seus dados biométricos serão permanentemente removidos.</AlertDialogDescription>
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
