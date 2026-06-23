import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Cpu,
  RefreshCw,
  XCircle,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

function ProviderCard({
  provider,
  isActive,
}: {
  provider: {
    name: string;
    label: string;
    threshold: number;
    available: boolean;
    detail: string;
    recommended: boolean;
  };
  isActive: boolean;
}) {
  const statusIcon = provider.available ? (
    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
  ) : (
    <XCircle className="h-4 w-4 text-red-400" />
  );

  return (
    <div
      className={`relative rounded-lg border p-4 transition-all ${
        isActive
          ? "border-cyan-500 bg-cyan-500/10"
          : "border-white/10 bg-white/5 hover:border-white/20"
      }`}
    >
      {isActive && (
        <span className="absolute -top-2.5 left-4 rounded-full bg-cyan-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-black">
          Ativo
        </span>
      )}
      {provider.recommended && !isActive && (
        <span className="absolute -top-2.5 left-4 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-black">
          Recomendado
        </span>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {statusIcon}
            <span className="font-medium text-sm text-white">{provider.label}</span>
          </div>
          <p className="text-xs text-slate-400 mb-2">{provider.detail}</p>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-500">Threshold:</span>
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-cyan-300">
              {provider.threshold}
            </code>
            <span className="text-slate-500">Modelo:</span>
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-slate-300">
              {provider.name === "deepface"
                ? "Facenet512 (512d)"
                : provider.name === "insightface"
                ? "ArcFace (512d)"
                : "Simulated (128d)"}
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FaceEngine() {
  const [regenerating, setRegenerating] = useState(false);

  const { data: status, isLoading, refetch } = trpc.faceEngine.status.useQuery(undefined, {
    refetchInterval: 30_000,
  });

  const regenerateMutation = trpc.faceEngine.regenerateAll.useMutation({
    onMutate: () => setRegenerating(true),
    onSuccess: (data) => {
      setRegenerating(false);
      if (data.success) {
        toast.success(`${data.processed} embeddings regenerados com sucesso`, {
          description: `Provider: ${data.provider} | Threshold: ${data.threshold}`,
        });
      } else {
        toast.warning(`${data.processed} sucesso, ${data.failed} falhas`, {
          description: data.errors?.join("; "),
        });
      }
      refetch();
    },
    onError: (err) => {
      setRegenerating(false);
      toast.error("Erro na regeneração", { description: err.message });
    },
  });

  const handleRegenerate = () => {
    if (!confirm("Regenerar todos os embeddings com o motor atual? Esta operação pode demorar alguns minutos.")) return;
    regenerateMutation.mutate();
  };

  return (
    <DashboardLayout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Motor Facial</h1>
            <p className="text-sm text-slate-400 mt-1">
              Configuração do provider de reconhecimento biométrico e gestão de embeddings
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-white/20 text-slate-300 hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Atualizar
          </Button>
        </div>

        {/* Status Card */}
        <Card className="border-white/10 bg-white/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              Status do Motor Ativo
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-16 animate-pulse rounded bg-white/10" />
            ) : status ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {status.health.healthy ? (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/20">
                      <XCircle className="h-5 w-5 text-red-400" />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white capitalize">
                        {status.activeEngine}
                      </span>
                      <Badge
                        className={
                          status.health.healthy
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                            : "bg-red-500/20 text-red-300 border-red-500/30"
                        }
                      >
                        {status.health.healthy ? "Operacional" : "Indisponível"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{status.health.detail}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Threshold ativo</div>
                  <code className="text-lg font-bold text-cyan-400">{status.activeThreshold}</code>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Instrução de configuração */}
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-amber-300 mb-1">Como trocar o motor facial</p>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Defina a variável de ambiente{" "}
                  <code className="rounded bg-white/10 px-1 text-amber-300">FACE_ENGINE</code>{" "}
                  com o valor desejado (
                  <code className="text-slate-300">simulated</code> |{" "}
                  <code className="text-slate-300">deepface</code> |{" "}
                  <code className="text-slate-300">insightface</code>) e reinicie o servidor.
                  Para o DeepFace, também defina{" "}
                  <code className="rounded bg-white/10 px-1 text-amber-300">DEEPFACE_SERVICE_URL</code>{" "}
                  apontando para o microserviço Python (padrão:{" "}
                  <code className="text-slate-300">http://localhost:8001</code>).
                </p>
                <div className="mt-2 rounded bg-black/30 p-2 font-mono text-xs text-slate-300">
                  <span className="text-slate-500"># Ativar DeepFace</span>
                  <br />
                  FACE_ENGINE=deepface
                  <br />
                  DEEPFACE_SERVICE_URL=http://localhost:8001
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Providers disponíveis */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            Providers Disponíveis
          </h2>
          <div className="space-y-3">
            {isLoading
              ? [1, 2, 3].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-lg bg-white/5" />
                ))
              : status?.providers.map((p) => (
                  <ProviderCard
                    key={p.name}
                    provider={p}
                    isActive={p.name === status.activeEngine}
                  />
                ))}
          </div>
        </div>

        <Separator className="bg-white/10" />

        {/* Regeneração de Embeddings */}
        <Card className="border-white/10 bg-white/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-400">
              Regeneração de Embeddings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-400 leading-relaxed">
              Regenera todos os embeddings faciais ativos usando o motor atual. Use esta operação
              após trocar o provider para garantir que todos os vetores usem o mesmo modelo e
              dimensão. Embeddings gerados por modelos diferentes <strong className="text-white">não são comparáveis</strong>.
            </p>

            <div className="rounded-lg border border-white/10 bg-black/20 p-3 text-xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-400">
                <ChevronRight className="h-3 w-3 text-cyan-400" />
                <span>Simulated → DeepFace: <strong className="text-white">regeneração obrigatória</strong> (128d → 512d)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <ChevronRight className="h-3 w-3 text-cyan-400" />
                <span>DeepFace → InsightFace: <strong className="text-white">regeneração obrigatória</strong> (modelos diferentes)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <ChevronRight className="h-3 w-3 text-emerald-400" />
                <span>Mesmo provider, reinício do serviço: <strong className="text-white">não necessário</strong></span>
              </div>
            </div>

            <Button
              onClick={handleRegenerate}
              disabled={regenerating || !status?.health.healthy}
              className="bg-cyan-600 hover:bg-cyan-500 text-white"
            >
              {regenerating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Regenerando...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerar Todos os Embeddings
                </>
              )}
            </Button>
            {!status?.health.healthy && (
              <p className="text-xs text-red-400">
                Motor facial indisponível — ative o provider antes de regenerar.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Guia de migração para InsightFace */}
        <Card className="border-white/10 bg-white/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-slate-400">
              Migração para Produto Comercial (InsightFace / ArcFace)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-slate-400 list-decimal list-inside">
              <li>Obtenha a licença comercial do InsightFace (<a href="https://insightface.ai" target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">insightface.ai</a>)</li>
              <li>Implante o microserviço Python com o modelo ArcFace (veja <code className="text-slate-300">face_service/README.md</code>)</li>
              <li>Defina <code className="rounded bg-white/10 px-1 text-amber-300">FACE_ENGINE=insightface</code> e <code className="rounded bg-white/10 px-1 text-amber-300">DEEPFACE_SERVICE_URL</code> apontando para o novo serviço</li>
              <li>Clique em <strong className="text-white">Regenerar Todos os Embeddings</strong> acima</li>
              <li>Calibre o threshold com base em dados reais (recomendado: 0.25 para ArcFace)</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
