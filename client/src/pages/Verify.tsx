import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Scan, CheckCircle2, XCircle, AlertCircle, Upload, ImageIcon } from "lucide-react";

type VerifyResult = {
  decision: "autorizado" | "negado" | "erro";
  reason: string;
  distance?: number | null;
  threshold?: number;
  user?: { id: number; name: string; department?: string | null } | null;
};

export default function Verify() {
  const [deviceId, setDeviceId] = useState<number | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: devices = [] } = trpc.devices.list.useQuery();

  const verifyMutation = trpc.access.verify.useMutation({
    onSuccess: (res) => {
      setResult(res as VerifyResult);
      if (res.decision === "autorizado") toast.success("Acesso autorizado!");
      else if (res.decision === "negado") toast.error("Acesso negado");
      else toast.warning("Erro na verificação");
    },
    onError: (e) => { toast.error(e.message); setResult(null); },
    onSettled: () => setVerifying(false),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) { toast.error("Formato inválido"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { const b64 = ev.target?.result as string; setPreview(b64); setImageBase64(b64); setResult(null); };
    reader.readAsDataURL(file);
  };

  const handleVerify = () => {
    if (!imageBase64) { toast.error("Selecione uma imagem"); return; }
    setVerifying(true);
    verifyMutation.mutate({ imageBase64, deviceId, fileName: "verify.jpg" });
  };

  const decisionConfig = {
    autorizado: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/30", label: "ACESSO AUTORIZADO" },
    negado: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/30", label: "ACESSO NEGADO" },
    erro: { icon: AlertCircle, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/30", label: "ERRO NA VERIFICAÇÃO" },
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
          <Scan className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Verificação Facial</h1>
          <p className="text-sm text-muted-foreground">Teste de reconhecimento facial em tempo real</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload */}
        <div className="space-y-4 p-5 rounded-xl border border-border/50 bg-card">
          <h2 className="font-semibold text-foreground">Imagem para verificação</h2>

          <div className="space-y-1.5">
            <Label>Dispositivo (opcional)</Label>
            <Select value={deviceId?.toString() ?? "none"} onValueChange={(v) => setDeviceId(v === "none" ? undefined : Number(v))}>
              <SelectTrigger><SelectValue placeholder="Sem dispositivo específico" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem dispositivo</SelectItem>
                {devices.map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div
            className="border-2 border-dashed border-border/50 rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
            onClick={() => fileRef.current?.click()}
          >
            {preview ? (
              <img src={preview} alt="Preview" className="w-full h-48 object-cover rounded-lg" />
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <ImageIcon className="w-12 h-12 opacity-40" />
                <p className="text-sm">Clique para selecionar imagem</p>
                <p className="text-xs opacity-60">JPEG, PNG ou WebP</p>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

          <div className="flex gap-2">
            {preview && <Button variant="outline" size="sm" onClick={() => { setPreview(null); setImageBase64(null); setResult(null); }} className="flex-1">Limpar</Button>}
            <Button onClick={handleVerify} disabled={verifying || !imageBase64} className="flex-1 bg-primary text-primary-foreground">
              {verifying ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />Verificando...</span>
              ) : (
                <><Scan className="w-4 h-4 mr-2" />Verificar Acesso</>
              )}
            </Button>
          </div>
        </div>

        {/* Resultado */}
        <div className="p-5 rounded-xl border border-border/50 bg-card space-y-4">
          <h2 className="font-semibold text-foreground">Resultado</h2>
          {!result ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
              <Scan className="w-12 h-12 opacity-20 mb-3" />
              <p className="text-sm">Aguardando verificação...</p>
            </div>
          ) : (() => {
            const cfg = decisionConfig[result.decision];
            const Icon = cfg.icon;
            return (
              <div className="space-y-4">
                <div className={`flex items-center gap-3 p-4 rounded-xl border ${cfg.bg}`}>
                  <Icon className={`w-8 h-8 ${cfg.color} flex-shrink-0`} />
                  <div>
                    <p className={`text-lg font-bold ${cfg.color}`}>{cfg.label}</p>
                    <p className="text-sm text-muted-foreground">{result.reason}</p>
                  </div>
                </div>

                {result.user && (
                  <div className="p-3 rounded-lg bg-accent/30 border border-border/50">
                    <p className="text-xs text-muted-foreground mb-1">Usuário identificado</p>
                    <p className="font-semibold text-foreground">{result.user.name}</p>
                    {result.user.department && <p className="text-sm text-muted-foreground">{result.user.department}</p>}
                  </div>
                )}

                <div className="space-y-2">
                  {result.distance !== undefined && result.distance !== null && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Distância cosseno</span>
                      <span className="font-mono text-foreground">{result.distance.toFixed(4)}</span>
                    </div>
                  )}
                  {result.threshold !== undefined && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Threshold</span>
                      <span className="font-mono text-foreground">{result.threshold.toFixed(2)}</span>
                    </div>
                  )}
                  {result.distance !== undefined && result.distance !== null && result.threshold !== undefined && (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Similaridade</span>
                        <span>{((1 - result.distance / 2) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-border/50 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${result.decision === "autorizado" ? "bg-emerald-500" : "bg-red-500"}`}
                          style={{ width: `${Math.max(0, Math.min(100, (1 - result.distance / 2) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Info */}
      <div className="p-4 rounded-xl border border-border/50 bg-card/50 text-sm text-muted-foreground">
        <p className="font-medium text-foreground mb-2">Como funciona a verificação</p>
        <ol className="space-y-1 list-decimal list-inside">
          <li>A imagem é enviada ao servidor e salva no S3</li>
          <li>Um embedding facial (128 dimensões) é gerado a partir da imagem</li>
          <li>O embedding é comparado com todos os embeddings cadastrados usando distância cosseno</li>
          <li>Se a distância ≤ threshold ({0.40}) e o usuário tem permissão válida, o acesso é autorizado</li>
          <li>O resultado é registrado no log de acesso</li>
        </ol>
      </div>
    </div>
  );
}
