import { useState, useRef, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Scan, CheckCircle2, XCircle, AlertCircle, CloudUpload,
  User, Cpu, Clock, Activity, Shield, Zap, CircleCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
type VerifyResult = {
  decision: "autorizado" | "negado" | "erro";
  reason: string;
  distance?: number | null;
  threshold?: number;
  decisionTimeMs?: number | null;
  user?: { id: number; name: string; department?: string | null } | null;
};

type HistoryItem = VerifyResult & { timestamp: Date; imagePreview: string };

const DECISION_CONFIG = {
  autorizado: {
    icon: CheckCircle2,
    label: "ACESSO AUTORIZADO",
    cls: "border-emerald-500/40 bg-emerald-500/10",
    textCls: "text-emerald-400",
    badgeCls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.15)]",
  },
  negado: {
    icon: XCircle,
    label: "ACESSO NEGADO",
    cls: "border-red-500/40 bg-red-500/10",
    textCls: "text-red-400",
    badgeCls: "bg-red-500/20 text-red-400 border-red-500/30",
    glow: "shadow-[0_0_30px_rgba(239,68,68,0.15)]",
  },
  erro: {
    icon: AlertCircle,
    label: "ERRO NA VERIFICAÇÃO",
    cls: "border-amber-500/40 bg-amber-500/10",
    textCls: "text-amber-400",
    badgeCls: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.15)]",
  },
};

// ─── Confidence Bar ───────────────────────────────────────────────────────────
function ConfidenceBar({ distance, threshold = 0.4 }: { distance: number; threshold?: number }) {
  const confidence = Math.max(0, Math.min(100, Math.round((1 - distance / threshold) * 100)));
  const isGood = confidence >= 60;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">Confiança biométrica</span>
        <span className={cn("font-bold", isGood ? "text-emerald-400" : "text-red-400")}>{confidence}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all duration-700", isGood ? "bg-emerald-500" : "bg-red-500")}
          style={{ width: `${confidence}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>Distância: {distance.toFixed(4)}</span>
        <span>Limiar: {threshold}</span>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Verify() {
  const [deviceId, setDeviceId] = useState<number | undefined>(undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: devices = [] } = trpc.devices.list.useQuery();

  const verifyMutation = trpc.access.verify.useMutation({
    onSuccess: (res) => {
      const r = res as VerifyResult;
      setResult(r);
      if (preview) {
        setHistory((h) => [{ ...r, timestamp: new Date(), imagePreview: preview }, ...h.slice(0, 9)]);
      }
      if (r.decision === "autorizado") toast.success("Acesso autorizado!");
      else if (r.decision === "negado") toast.error("Acesso negado");
      else toast.warning("Erro na verificação");
    },
    onError: (e) => { toast.error(e.message); setResult(null); },
    onSettled: () => setVerifying(false),
  });

  const processFile = useCallback((file: File) => {
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) { toast.error("Formato inválido"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { const b64 = ev.target?.result as string; setPreview(b64); setImageBase64(b64); setResult(null); };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (file) processFile(file);
  };
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files?.[0]; if (file) processFile(file);
  }, [processFile]);

  const handleVerify = () => {
    if (!imageBase64) { toast.error("Selecione uma imagem"); return; }
    setVerifying(true);
    verifyMutation.mutate({ imageBase64, deviceId, fileName: "verify.jpg" });
  };

  return (
    <DashboardLayout>
    <div className="p-5 space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">Verificação Facial</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Estação de verificação biométrica — operação em tempo real</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left — Upload + Result */}
        <div className="lg:col-span-3 space-y-4">
          {/* Station card */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" /> Estação de Verificação
              </h2>
              <Badge variant="outline" className="text-xs gap-1 text-emerald-400 border-emerald-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Sistema ativo
              </Badge>
            </div>

            {/* Device selector */}
            <div className="space-y-1.5">
              <Label className="text-xs">Dispositivo (opcional)</Label>
              <Select value={deviceId?.toString() ?? "none"} onValueChange={(v) => setDeviceId(v === "none" ? undefined : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Sem dispositivo específico" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem dispositivo específico</SelectItem>
                  {(devices as any[]).map((d) => <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.code})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Dropzone */}
            <div
              className={cn(
                "relative border-2 border-dashed rounded-xl transition-all cursor-pointer overflow-hidden",
                dragging ? "border-primary bg-primary/10 scale-[1.01]" : "border-border hover:border-primary/50 hover:bg-primary/5",
                preview ? "p-0" : "p-10"
              )}
              onClick={() => !preview && fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              {preview ? (
                <div className="relative group">
                  <img src={preview} alt="Preview" className="w-full h-64 object-cover" />
                  {/* Scan overlay */}
                  {verifying && (
                    <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-3">
                      <div className="h-12 w-12 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
                      <p className="text-sm text-primary font-medium">Analisando biometria...</p>
                    </div>
                  )}
                  {/* Result overlay */}
                  {result && !verifying && (
                    <div className={cn(
                      "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70",
                    )}>
                      {(() => {
                        const cfg = DECISION_CONFIG[result.decision];
                        const Icon = cfg.icon;
                        return (
                          <>
                            <Icon className={cn("h-12 w-12", cfg.textCls)} />
                            <p className={cn("text-sm font-bold tracking-widest", cfg.textCls)}>{cfg.label}</p>
                            {result.user && <p className="text-xs text-white/70">{result.user.name}</p>}
                          </>
                        );
                      })()}
                    </div>
                  )}
                  {/* Change image button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); setPreview(null); setImageBase64(null); setResult(null); fileRef.current?.click(); }}
                    className="absolute top-2 right-2 h-7 px-2 rounded-md bg-black/60 text-white text-xs hover:bg-black/80 transition-colors"
                  >
                    Trocar
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className={cn("h-14 w-14 rounded-full flex items-center justify-center transition-all", dragging ? "bg-primary/20" : "bg-muted")}>
                    <CloudUpload className={cn("h-7 w-7", dragging ? "text-primary" : "text-muted-foreground")} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{dragging ? "Solte aqui!" : "Arraste ou clique para selecionar"}</p>
                    <p className="text-xs text-muted-foreground mt-1">JPEG, PNG ou WebP · Máx 5MB</p>
                  </div>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

            {/* Orientações */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Orientações para imagem ideal</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {["Rosto centralizado","Sem óculos escuros","Boa iluminação","Expressão neutra"].map((tip) => (
                  <div key={tip} className="flex items-center gap-1.5 text-xs text-emerald-400">
                    <CircleCheck className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Simulation buttons */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => {
                  const fake: VerifyResult = { decision: "autorizado", reason: "Rosto reconhecido", distance: 0.18, threshold: 0.4, decisionTimeMs: 142, user: { id: 0, name: "Simulação" } };
                  setResult(fake);
                  setHistory((h) => [{ ...fake, timestamp: new Date(), imagePreview: preview ?? "" }, ...h.slice(0, 9)]);
                  toast.success("Simulação: Acesso autorizado");
                }}
                className="h-9 rounded-lg text-xs font-semibold bg-emerald-600/80 hover:bg-emerald-600 text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Autorizado
              </button>
              <button
                onClick={() => {
                  const fake: VerifyResult = { decision: "negado", reason: "Rosto não identificado", distance: 0.71, threshold: 0.4, decisionTimeMs: 98 };
                  setResult(fake);
                  setHistory((h) => [{ ...fake, timestamp: new Date(), imagePreview: preview ?? "" }, ...h.slice(0, 9)]);
                  toast.error("Simulação: Acesso negado");
                }}
                className="h-9 rounded-lg text-xs font-semibold bg-red-600/80 hover:bg-red-600 text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle className="h-3.5 w-3.5" /> Negado
              </button>
              <button
                onClick={() => {
                  const fake: VerifyResult = { decision: "erro", reason: "Dispositivo offline" };
                  setResult(fake);
                  setHistory((h) => [{ ...fake, timestamp: new Date(), imagePreview: preview ?? "" }, ...h.slice(0, 9)]);
                  toast.warning("Simulação: Erro na verificação");
                }}
                className="h-9 rounded-lg text-xs font-semibold bg-amber-600/80 hover:bg-amber-600 text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <AlertCircle className="h-3.5 w-3.5" /> Erro
              </button>
            </div>

            <Button onClick={handleVerify} disabled={!imageBase64 || verifying} className="w-full gap-2 h-11">
              {verifying ? (
                <><span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Verificando...</>
              ) : (
                <><Scan className="h-4 w-4" /> Verificar Acesso</>
              )}
            </Button>
          </div>

          {/* Result card */}
          {result && !verifying && (() => {
            const cfg = DECISION_CONFIG[result.decision];
            const Icon = cfg.icon;
            return (
              <div className={cn("rounded-xl border p-5 space-y-4 transition-all", cfg.cls, cfg.glow)}>
                <div className="flex items-center gap-3">
                  <Icon className={cn("h-7 w-7", cfg.textCls)} />
                  <div>
                    <p className={cn("text-base font-bold tracking-wide", cfg.textCls)}>{cfg.label}</p>
                    <p className="text-xs text-muted-foreground">{result.reason}</p>
                  </div>
                </div>

                {result.user && (
                  <div className="flex items-center gap-3 rounded-lg bg-card/50 border border-border p-3">
                    <div className="h-9 w-9 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{result.user.name}</p>
                      {result.user.department && <p className="text-xs text-muted-foreground">{result.user.department}</p>}
                    </div>
                  </div>
                )}

                {result.distance != null && (
                  <ConfidenceBar distance={result.distance} threshold={result.threshold} />
                )}

                <div className="flex gap-3 text-xs text-muted-foreground">
                  {result.decisionTimeMs != null && (
                    <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> {result.decisionTimeMs}ms</span>
                  )}
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date().toLocaleTimeString("pt-BR")}</span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Right — History */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Histórico da Sessão
            </h2>
            {history.length > 0 && (
              <button onClick={() => setHistory([])} className="text-xs text-muted-foreground hover:text-foreground transition-colors">Limpar</button>
            )}
          </div>
          <div className="divide-y divide-border">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <Cpu className="h-8 w-8 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">Nenhuma verificação realizada</p>
                <p className="text-xs text-muted-foreground/60 mt-1">O histórico aparecerá aqui</p>
              </div>
            ) : history.map((item, i) => {
              const cfg = DECISION_CONFIG[item.decision];
              const Icon = cfg.icon;
              return (
                <div key={i} className="flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors">
                  <img src={item.imagePreview} alt="" className="h-10 w-10 rounded-lg object-cover flex-shrink-0 border border-border" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className={cn("h-3.5 w-3.5 flex-shrink-0", cfg.textCls)} />
                      <span className={cn("text-xs font-semibold truncate", cfg.textCls)}>
                        {item.user?.name ?? cfg.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {item.timestamp.toLocaleTimeString("pt-BR")}
                      {item.distance != null && ` · dist: ${item.distance.toFixed(3)}`}
                    </p>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px] flex-shrink-0", cfg.badgeCls)}>
                    {item.decision}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
    </DashboardLayout>
  );
}
