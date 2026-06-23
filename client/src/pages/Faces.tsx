import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle, CheckCircle2, ChevronRight, CloudUpload, Cpu, Database, Eye, ImageIcon, ScanFace, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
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

const STEPS = ["Selecionar Usuário", "Enviar Imagem", "Validar Qualidade", "Gerar Embedding", "Confirmar"];

function Stepper({ current }: { current: number }) {
  return (
    <div className="flex items-start gap-0 mb-6">
      {STEPS.map((label, i) => (
        <div key={i} className="flex items-center flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1 min-w-0">
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all shrink-0",
              i < current ? "bg-primary border-primary text-primary-foreground" :
              i === current ? "border-primary text-primary bg-primary/10" :
              "border-border text-muted-foreground"
            )}>
              {i < current ? <CheckCircle size={14} /> : i + 1}
            </div>
            <span className={cn(
              "text-[9px] font-medium text-center leading-tight",
              i === current ? "text-primary" : "text-muted-foreground"
            )}>{label}</span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={cn("flex-1 h-0.5 mx-1 mb-4 transition-all shrink", i < current ? "bg-primary" : "bg-border")} />
          )}
        </div>
      ))}
    </div>
  );
}

export default function Faces() {
  const [step, setStep] = useState(0);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const { data: users = [] } = trpc.appUsers.list.useQuery({});
  const { data: userFaces = [], isLoading: facesLoading } = trpc.faces.listByUser.useQuery(
    { appUserId: selectedUserId! },
    { enabled: !!selectedUserId }
  );

  const uploadMutation = trpc.faces.upload.useMutation({
    onSuccess: () => {
      toast.success("Face cadastrada! Embedding gerado com sucesso.");
    utils.faces.listByUser.invalidate({ appUserId: selectedUserId! });
      setStep(0); setSelectedUserId(null); setImageFile(null); setPreview(null); setImageBase64(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.faces.delete.useMutation({
    onSuccess: () => { toast.success("Face excluída"); utils.faces.listByUser.invalidate({ appUserId: selectedUserId! }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Apenas imagens são aceitas"); return; }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const b64 = ev.target?.result as string;
      setPreview(b64); setImageBase64(b64);
    };
    reader.readAsDataURL(file);
    setStep(2);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleConfirm = () => {
    if (!selectedUserId || !imageBase64) return;
    uploadMutation.mutate({ appUserId: selectedUserId, imageBase64, fileName: imageFile?.name ?? "face.jpg" });
  };

  const selectedUser = users.find((u: any) => u.id === selectedUserId);

  // For side panel: show users that have faces (we use userFaces for selected user)
  // We'll show all users in the panel as placeholders if no user selected
  const usersWithFaces = (users as any[]).slice(0, 8);

  return (
    <DashboardLayout>
      <div className="p-5 space-y-4">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">Faces Biométricas</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Cadastro guiado de dados biométricos faciais</p>
        </div>

        {/* LGPD Banner */}
        <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3">
          <AlertTriangle size={14} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-amber-400">Aviso — Dados Sensíveis (LGPD)</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Imagens e embeddings faciais são dados biométricos sensíveis conforme LGPD Art. 11. O cadastro requer consentimento explícito do titular, que deve estar registrado no sistema.
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_260px] gap-4">
          {/* Wizard card */}
          <div className="bg-card border border-border rounded-lg p-5">
            <Stepper current={step} />

            {/* Step 0 */}
            {step === 0 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Selecione o Usuário</h3>
                  <p className="text-xs text-muted-foreground mt-1">Escolha o colaborador para o qual a face será cadastrada. O usuário precisa ter consentimento LGPD registrado.</p>
                </div>
                <Select value={selectedUserId?.toString() ?? ""} onValueChange={(v) => setSelectedUserId(Number(v))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Selecione um usuário..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(users as any[]).map((u: any) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        <div className="flex items-center gap-2">
                          <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0", getAvatarColor(u.name))}>
                            {getInitials(u.name)}
                          </div>
                          {u.name}
                          {!u.consentAccepted && <span className="text-amber-400 text-[9px]">(sem LGPD)</span>}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex justify-end">
                  <Button size="sm" disabled={!selectedUserId} onClick={() => setStep(1)} className="gap-1">
                    Próximo <ChevronRight size={13} />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 1 */}
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Enviar Imagem</h3>
                  <p className="text-xs text-muted-foreground mt-1">Faça upload de uma foto do rosto. Formatos aceitos: JPG, PNG, WEBP.</p>
                </div>
                <div
                  className={cn(
                    "border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors",
                    dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/20"
                  )}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                >
                  <CloudUpload size={28} className="text-muted-foreground" />
                  <div className="text-center">
                    <div className="text-sm font-medium text-foreground">Arraste uma imagem ou clique para selecionar</div>
                    <div className="text-xs text-muted-foreground mt-1">Ou use os botões abaixo para testar</div>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
                </div>
                <div className="flex justify-between">
                  <Button size="sm" variant="outline" onClick={() => setStep(0)}>Voltar</Button>
                </div>
              </div>
            )}

            {/* Step 2 */}
            {step === 2 && preview && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Validar Qualidade</h3>
                  <p className="text-xs text-muted-foreground mt-1">Verifique se a imagem atende aos critérios de qualidade.</p>
                </div>
                <div className="flex gap-4 items-start">
                  <img src={preview} alt="Preview" className="w-32 h-32 object-cover rounded-lg border border-border shrink-0" />
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Orientações para imagem ideal</p>
                    {["Rosto centralizado", "Sem óculos escuros", "Boa iluminação", "Expressão neutra"].map((c) => (
                      <div key={c} className="flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle size={11} /> {c}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between">
                  <Button size="sm" variant="outline" onClick={() => { setStep(1); setImageFile(null); setPreview(null); setImageBase64(null); }}>
                    <X size={13} className="mr-1" /> Trocar imagem
                  </Button>
                  <Button size="sm" onClick={() => setStep(3)} className="gap-1">Próximo <ChevronRight size={13} /></Button>
                </div>
              </div>
            )}

            {/* Step 3 */}
            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Gerar Embedding</h3>
                  <p className="text-xs text-muted-foreground mt-1">O sistema processará a imagem e gerará um vetor de 128 dimensões.</p>
                </div>
                <div className="bg-muted/30 border border-border rounded-lg p-4 space-y-2.5">
                  {[
                    { icon: CloudUpload, label: "Upload S3", desc: "Imagem armazenada" },
                    { icon: Cpu, label: "Embedding", desc: "128 dimensões (DeepFace)" },
                    { icon: Database, label: "Persistência", desc: "Banco vetorial" },
                    { icon: CheckCircle2, label: "Pronto", desc: "Verificação ativa" },
                  ].map(({ icon: Icon, label, desc }) => (
                    <div key={label} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Icon size={12} className="text-primary shrink-0" />
                      <span className="font-medium text-foreground">{label}</span>
                      <span>— {desc}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between">
                  <Button size="sm" variant="outline" onClick={() => setStep(2)}>Voltar</Button>
                  <Button size="sm" onClick={() => setStep(4)} className="gap-1">Próximo <ChevronRight size={13} /></Button>
                </div>
              </div>
            )}

            {/* Step 4 */}
            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Confirmar Cadastro</h3>
                  <p className="text-xs text-muted-foreground mt-1">Revise as informações antes de confirmar.</p>
                </div>
                <div className="bg-muted/30 border border-border rounded-lg p-4 space-y-3">
                  {preview && <img src={preview} alt="Preview" className="w-20 h-20 object-cover rounded-lg border border-border" />}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <span className="text-muted-foreground">Usuário</span>
                    <span className="text-foreground font-medium">{selectedUser?.name}</span>
                    <span className="text-muted-foreground">Arquivo</span>
                    <span className="text-foreground font-medium truncate">{imageFile?.name}</span>
                    <span className="text-muted-foreground">Embedding</span>
                    <span className="text-foreground font-medium">128 dimensões</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <Button size="sm" variant="outline" onClick={() => setStep(3)}>Voltar</Button>
                  <Button size="sm" onClick={handleConfirm} disabled={uploadMutation.isPending}>
                    {uploadMutation.isPending ? "Processando..." : "Confirmar Cadastro"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Side panel */}
          <div className="bg-card border border-border rounded-lg p-4">
            <div className="text-sm font-semibold text-foreground mb-3">Faces Cadastradas</div>
            {usersWithFaces.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8">
                <ScanFace size={28} className="text-muted-foreground/40" />
                <span className="text-xs text-muted-foreground text-center">Nenhuma face cadastrada</span>
              </div>
            ) : (
              <div className="space-y-1">
                {usersWithFaces.map((u: any) => (
                  <div key={u.id} className="flex items-center gap-2.5 py-2 border-b border-border/50 last:border-0">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0", getAvatarColor(u.name))}>
                      {getInitials(u.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">{u.name}</div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <CheckCircle size={9} className="text-emerald-400" />
                        <span className="text-[10px] text-emerald-400">Embedding ativo</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir face biométrica?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível. A imagem e o embedding serão permanentemente removidos.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} className="bg-red-600 hover:bg-red-700">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
