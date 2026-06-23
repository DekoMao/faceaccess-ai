import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { ScanFace, Upload, Trash2, CheckCircle2, XCircle, ImageIcon } from "lucide-react";

export default function Faces() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const utils = trpc.useUtils();
  const { data: users = [] } = trpc.appUsers.list.useQuery({ status: "ativo" });
  const { data: faces = [], isLoading } = trpc.faces.listByUser.useQuery(
    { appUserId: selectedUserId! },
    { enabled: !!selectedUserId }
  );

  const uploadMutation = trpc.faces.upload.useMutation({
    onSuccess: (res) => {
      toast.success(`Face cadastrada! Embedding gerado com ${res.embeddingGenerated ? "sucesso" : "falha"}.`);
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
  };

  const handleUpload = () => {
    if (!selectedUserId || !imageBase64) { toast.error("Selecione um usuário e uma imagem"); return; }
    setUploading(true);
    uploadMutation.mutate({ appUserId: selectedUserId, imageBase64, fileName: "face.jpg" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
          <ScanFace className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Faces Biométricas</h1>
          <p className="text-sm text-muted-foreground">Cadastro de imagens faciais e geração de embeddings</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload panel */}
        <div className="lg:col-span-1 space-y-4 p-5 rounded-xl border border-border/50 bg-card">
          <h2 className="font-semibold text-foreground">Cadastrar Face</h2>
          <div className="space-y-1.5">
            <Label>Usuário *</Label>
            <Select value={selectedUserId?.toString() ?? ""} onValueChange={(v) => setSelectedUserId(Number(v))}>
              <SelectTrigger><SelectValue placeholder="Selecione um usuário" /></SelectTrigger>
              <SelectContent>
                {users.map((u) => <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Drop zone */}
          <div
            className="border-2 border-dashed border-border/50 rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-full h-40 object-cover rounded-lg mx-auto" />
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <ImageIcon className="w-10 h-10 opacity-40" />
                <p className="text-sm">Clique para selecionar imagem</p>
                <p className="text-xs opacity-60">JPEG, PNG ou WebP · Máx 5MB</p>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

          {preview && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setPreview(null); setImageBase64(null); }} className="flex-1">Remover</Button>
              <Button onClick={handleUpload} disabled={uploading || !selectedUserId} className="flex-1 bg-primary text-primary-foreground">
                {uploading ? "Processando..." : <><Upload className="w-4 h-4 mr-1.5" />Cadastrar</>}
              </Button>
            </div>
          )}

          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs text-primary/80 space-y-1">
            <p className="font-medium">Processo automático:</p>
            <p>1. Upload da imagem para S3</p>
            <p>2. Geração do embedding facial (128 dims)</p>
            <p>3. Persistência no banco vetorial</p>
          </div>
        </div>

        {/* Faces list */}
        <div className="lg:col-span-2 rounded-xl border border-border/50 bg-card overflow-hidden">
          <div className="p-4 border-b border-border/50">
            <h2 className="font-semibold text-foreground">
              {selectedUserId ? `Faces cadastradas — ${users.find((u) => u.id === selectedUserId)?.name ?? ""}` : "Selecione um usuário para ver as faces"}
            </h2>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="border-border/50 hover:bg-transparent">
                <TableHead className="text-muted-foreground">Imagem</TableHead>
                <TableHead className="text-muted-foreground">ID</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground">Embedding</TableHead>
                <TableHead className="text-muted-foreground">Cadastrada em</TableHead>
                <TableHead className="text-right text-muted-foreground">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!selectedUserId ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Selecione um usuário</TableCell></TableRow>
              ) : isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Carregando...</TableCell></TableRow>
              ) : faces.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-12">Nenhuma face cadastrada</TableCell></TableRow>
              ) : faces.map((f) => (
                <TableRow key={f.id} className="border-border/50 hover:bg-accent/30">
                  <TableCell>
                    <img src={f.imageUrl} alt="Face" className="w-12 h-12 rounded-lg object-cover border border-border/50" onError={(e) => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Crect fill='%23222' width='48' height='48'/%3E%3C/svg%3E"; }} />
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">#{f.id}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${f.status === "ativo" ? "badge-online" : "badge-offline"}`}>
                      {f.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    {(f as any).hasEmbedding ? (
                      <span className="flex items-center gap-1 text-emerald-400 text-xs"><CheckCircle2 className="w-3.5 h-3.5" /> Gerado</span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-400 text-xs"><XCircle className="w-3.5 h-3.5" /> Pendente</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{new Date(f.createdAt).toLocaleString("pt-BR")}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-500/20 hover:text-red-400" onClick={() => setDeleteId(f.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent className="bg-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir face?</AlertDialogTitle>
            <AlertDialogDescription>A imagem e o embedding serão desativados permanentemente.</AlertDialogDescription>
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
