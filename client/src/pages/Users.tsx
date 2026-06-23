import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Users as UsersIcon, Search, ShieldCheck } from "lucide-react";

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

export default function Users() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editUser, setEditUser] = useState<AppUser | null>(null);
  const [form, setForm] = useState({ ...emptyForm });

  const utils = trpc.useUtils();
  const { data: users = [], isLoading } = trpc.appUsers.list.useQuery({ status: statusFilter === "all" ? undefined : statusFilter });

  const createMutation = trpc.appUsers.create.useMutation({
    onSuccess: () => { toast.success("Usuário cadastrado com sucesso"); utils.appUsers.list.invalidate(); setDialogOpen(false); setForm({ ...emptyForm }); },
    onError: (e) => toast.error(e.message),
  });
  const updateMutation = trpc.appUsers.update.useMutation({
    onSuccess: () => { toast.success("Usuário atualizado"); utils.appUsers.list.invalidate(); setDialogOpen(false); setEditUser(null); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.appUsers.delete.useMutation({
    onSuccess: () => { toast.success("Usuário excluído"); utils.appUsers.list.invalidate(); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const openCreate = () => { setEditUser(null); setForm({ ...emptyForm }); setDialogOpen(true); };
  const openEdit = (u: AppUser) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email ?? "", employeeCode: u.employeeCode ?? "", department: u.department ?? "", jobRole: u.jobRole ?? "", accessRole: u.accessRole, status: u.status, consentAccepted: u.consentAccepted, notes: u.notes ?? "" });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editUser) {
      updateMutation.mutate({ id: editUser.id, ...form });
    } else {
      createMutation.mutate(form);
    }
  };

  const filtered = users.filter((u) => !search || u.name.toLowerCase().includes(search.toLowerCase()) || (u.email ?? "").toLowerCase().includes(search.toLowerCase()) || (u.employeeCode ?? "").toLowerCase().includes(search.toLowerCase()));

  const roleColors: Record<string, string> = { Admin: "bg-purple-500/20 text-purple-400 border-purple-500/30", Operador: "bg-blue-500/20 text-blue-400 border-blue-500/30", Auditor: "bg-amber-500/20 text-amber-400 border-amber-500/30" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
            <UsersIcon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Usuários</h1>
            <p className="text-sm text-muted-foreground">Cadastro de pessoas autorizadas</p>
          </div>
        </div>
        <Button onClick={openCreate} className="bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-2" /> Novo Usuário
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome, e-mail ou matrícula..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela */}
      <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50 hover:bg-transparent">
              <TableHead className="text-muted-foreground">Nome</TableHead>
              <TableHead className="text-muted-foreground">Matrícula</TableHead>
              <TableHead className="text-muted-foreground">Departamento</TableHead>
              <TableHead className="text-muted-foreground">Papel</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">LGPD</TableHead>
              <TableHead className="text-muted-foreground text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
            ) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-12">Nenhum usuário encontrado</TableCell></TableRow>
            ) : filtered.map((u) => (
              <TableRow key={u.id} className="border-border/50 hover:bg-accent/30">
                <TableCell>
                  <div>
                    <p className="font-medium text-foreground">{u.name}</p>
                    {u.email && <p className="text-xs text-muted-foreground">{u.email}</p>}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground font-mono text-sm">{u.employeeCode ?? "—"}</TableCell>
                <TableCell className="text-muted-foreground">{u.department ?? "—"}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${roleColors[u.accessRole] ?? ""}`}>
                    {u.accessRole}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${u.status === "ativo" ? "badge-online" : "badge-offline"}`}>
                    {u.status}
                  </span>
                </TableCell>
                <TableCell>
                  {u.consentAccepted ? (
                    <span className="flex items-center gap-1 text-emerald-400 text-xs"><ShieldCheck className="w-3.5 h-3.5" /> Aceito</span>
                  ) : (
                    <span className="text-red-400 text-xs">Pendente</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-accent" onClick={() => openEdit(u as AppUser)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/20 hover:text-red-400" onClick={() => setDeleteId(u.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Dialog Criar/Editar */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border/50 max-w-lg">
          <DialogHeader>
            <DialogTitle>{editUser ? "Editar Usuário" : "Novo Usuário"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label>Nome completo *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="João da Silva" />
              </div>
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="joao@empresa.com" type="email" />
              </div>
              <div className="space-y-1.5">
                <Label>Matrícula</Label>
                <Input value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="EMP001" />
              </div>
              <div className="space-y-1.5">
                <Label>Departamento</Label>
                <Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="TI" />
              </div>
              <div className="space-y-1.5">
                <Label>Cargo</Label>
                <Input value={form.jobRole} onChange={(e) => setForm({ ...form, jobRole: e.target.value })} placeholder="Analista" />
              </div>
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
            {/* Consentimento LGPD */}
            <div className="flex items-start gap-3 p-4 rounded-lg border border-amber-500/30 bg-amber-500/10">
              <Checkbox
                id="consent"
                checked={form.consentAccepted}
                onCheckedChange={(v) => setForm({ ...form, consentAccepted: !!v })}
                className="mt-0.5"
              />
              <label htmlFor="consent" className="text-sm text-amber-200 cursor-pointer leading-relaxed">
                <span className="font-medium">Consentimento LGPD:</span> O titular autoriza o tratamento de seus dados biométricos (imagem facial e embeddings) para fins de controle de acesso, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending} className="bg-primary text-primary-foreground">
              {editUser ? "Salvar alterações" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. O usuário e todos os seus dados serão removidos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} className="bg-destructive text-white hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
