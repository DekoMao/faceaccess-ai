import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { ScanFace, Upload, Trash2, CheckCircle2, XCircle, ImageIcon, CloudUpload, Cpu, Database, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/EmptyState";

// ─── Process Steps ────────────────────────────────────────────────────────────
const PROCESS_STEPS = [
  { icon: CloudUpload, label: "Upload S3",         desc: "Imagem armazenada" },
  { icon: Cpu,         label: "Embedding",          desc: "128 dimensões" },
  { icon: Database,    label: "Persistência",        desc: "Banco vetorial" },
  { icon: CheckCircle2,label: "Pronto",             desc: "Verificação ativa" },
];

function ProcessStepper({ active }: { active: boolean }) {
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
      <p className="text-xs font-semibold text-primary mb-2">Processo automático:</p>
      <div className="flex items-center gap-1">
        {PROCESS_STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className={cn(
                "flex flex-col items-center gap-0.5 flex-1",
                active ? "text-primary" : "text-muted-foreground"
              )}>
                <Icon className="h-3.5 w-3.5" />
                <span className="text-[9px] font-medium">{s.label}</span>
              </div>
              {i < PROCESS_STEPS.length - 1 && (
                <div className={cn("h-px w-3 mx-0.5", active ? "bg-primary" : "bg-muted")} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Face Card ────────────────────────────────────────────────────────────────
function FaceCard({ face, onDelete }: { face: any; onDelete: () => void }) {
  return (
    <div className="group relative rounded-xl border border-border bg-card overflow-hidden hover:border-primary/40 transition-all">
      <div className="aspect-square bg-muted/50 overflow-hidden">
        {face.imageUrl ? (
          <img src={face.imageUrl} alt="Face" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
          </div>
        )}
      </div>
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-muted-foreground">#{face.id}</span>
          <Badge
            variant="outline"
            className={cn("text-[10px] gap-1", face.active
              ? "text-emerald-400 border-emerald-500/30"
              : "text-muted-foreground border-border"
            )}
          >
            {face.active ? <CheckCircle2 className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}
            {face.active ? "Ativa" : "Inativa"}
          </Badge>
        </div>
        <div className="flex items-center justify-between">
          <span className={cn("text-[10px] flex items-center gap-1",
            face.embeddingGenerated ? "text-emerald-400" : "text-amber-400"
          )}>
            <Cpu className="h-2.5 w-2.5" />
            {face.embeddingGenerated ? "Embedding OK" : "Sem embedding"}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {new Date(face.createdAt).toLocaleDateString("pt-BR")}
          </span>
        </div>
      </div>
      {/* Overlay actions */}
      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
        {face.imageUrl && (
          <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" onClick={() => window.open(face.imageUrl, "_blank")}>
            <Eye className="h-3.5 w-3.5" /> Ver
          </Button>
        )}
        <Button size="sm" variant="destructive" className="h-8 gap-1 text-xs" onClick={onDelete}>
          <Trash2 className="h-3.5 w-3.5" /> Excluir
        </Button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Faces() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const utils = trpc.useUtils();
  const { data: users = [] } = trpc.appUsers.list.useQuery({ status: "ativo" });
  const { data: faces = [], isLoading } = trpc.faces.listByUser.useQuery(
    { appUserId: selectedUserId! },
    { enabled: !!selectedUserId }
  );

  const uploadMutation = trpc.faces.upload.useMutation({
    onSuccess: (res) => {
      toast.success(`Face cadastrada! Embedding ${res.embeddingGenerated ? "gerado com sucesso" : "pendente"}.`);
      utils.faces.listByUser.invalidate({ appUserId: selectedUserId! });
      setPreview(null); setImageBase64(null);
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => setUploading(false),
  });

  const deleteMutation = trpc.faces.delete.useMutation({
    onSuccess: () => { toast.success("Face excluída"); utils.faces.listByUser.invalidate({ appUserId: selectedUserId! }); setDeleteId(null); },
    onError: (e) => toast.error(e.message),
  });

  const processFile = useCallback((file: File) => {
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Formato inválido. Use JPEG, PNG ou WebP."); return;
    }
    if (file.size > 5 * 1024 * 1024) { toast.error("Arquivo muito grande. Máximo 5MB."); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64 = ev.target?.result as string;
      setPreview(base64); setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleUpload = () => {
    if (!selectedUserId || !imageBase64) { toast.error("Selecione um usuário e uma imagem"); return; }
    setUploading(true);
    uploadMutation.mutate({ appUserId: selectedUserId, imageBase64, fileName: "face.jpg" });
  };

  const selectedUser = users.find((u) => u.id === selectedUserId);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Faces Biométricas</h1>
        <p className="text-sm text-muted-foreground">Cadastro de imagens faciais e geração de embeddings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Upload Panel */}
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground">Cadastrar Nova Face</h2>

          {/* User selector */}
          <div className="space-y-1.5">
            <Label className="text-xs">Usuário *</Label>
            <Select value={selectedUserId?.toString() ?? ""} onValueChange={(v) => setSelectedUserId(Number(v))}>
              <SelectTrigger><SelectValue placeholder="Selecione um usuário" /></SelectTrigger>
              <SelectContent>
                {users.map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Dropzone */}
          <div
            className={cn(
              "relative border-2 border-dashed rounded-xl transition-all cursor-pointer",
              dragging ? "border-primary bg-primary/10 scale-[1.01]" : "border-border hover:border-primary/50 hover:bg-primary/5",
              preview ? "p-2" : "p-8"
            )}
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
            ) : (
              <div className="flex flex-col items-center gap-3 text-center">
                <div className={cn("h-12 w-12 rounded-full flex items-center justify-center transition-all", dragging ? "bg-primary/20" : "bg-muted")}>
                  <CloudUpload className={cn("h-6 w-6", dragging ? "text-primary" : "text-muted-foreground")} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {dragging ? "Solte aqui!" : "Arraste ou clique para selecionar"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">JPEG, PNG ou WebP · Máx 5MB</p>
                </div>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

          {preview && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => { setPreview(null); setImageBase64(null); }}>
                Remover
              </Button>
              <Button size="sm" className="flex-1 gap-1.5" onClick={handleUpload} disabled={uploading || !selectedUserId}>
                {uploading ? (
                  <><span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Processando...</>
                ) : (
                  <><Upload className="h-3.5 w-3.5" /> Cadastrar</>
                )}
              </Button>
            </div>
          )}

          <ProcessStepper active={uploading} />
        </div>

        {/* Faces Gallery */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {selectedUser ? `Faces de ${selectedUser.name}` : "Galeria de Faces"}
              </h2>
              {selectedUser && (
                <p className="text-xs text-muted-foreground mt-0.5">{faces.length} face{faces.length !== 1 ? "s" : ""} cadastrada{faces.length !== 1 ? "s" : ""}</p>
              )}
            </div>
            {faces.length > 0 && (
              <div className="flex gap-2">
                <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/30 gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {faces.filter((f: any) => f.embeddingGenerated).length} com embedding
                </Badge>
              </div>
            )}
          </div>

          <div className="p-4">
            {!selectedUserId ? (
              <EmptyState
                icon={ScanFace}
                title="Selecione um usuário"
                description="Escolha um usuário no painel ao lado para visualizar e gerenciar suas faces biométricas."
                className="py-16"
              />
            ) : isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-xl" />)}
              </div>
            ) : faces.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title="Nenhuma face cadastrada"
                description={`${selectedUser?.name} ainda não possui faces biométricas. Use o painel ao lado para cadastrar.`}
                className="py-16"
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {faces.map((face: any) => (
                  <FaceCard key={face.id} face={face} onDelete={() => setDeleteId(face.id)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir face biométrica?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível. A imagem e o embedding facial serão permanentemente removidos.</AlertDialogDescription>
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
