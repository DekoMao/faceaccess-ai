/**
 * FaceAccess AI — Face Embedding Provider Abstraction
 *
 * Permite trocar o motor de reconhecimento facial sem alterar os routers.
 * Selecione o provider via variável de ambiente FACE_ENGINE:
 *   - "simulated"  → SimulatedProvider (padrão dev/fallback, determinístico)
 *   - "deepface"   → DeepFaceProvider  (microserviço Python FastAPI + DeepFace)
 *   - "insightface"→ InsightFaceProvider (futuro — migração para produto comercial)
 *
 * Threshold recomendado por provider:
 *   - simulated:   0.40  (arbitrário, sem calibração real)
 *   - deepface:    0.30  (Facenet512, calibrado em LFW dataset)
 *   - insightface: 0.25  (ArcFace, alta precisão)
 */

export interface EmbeddingResult {
  /** Vetor de floats normalizado (norma unitária) */
  embedding: number[];
  /** Número de dimensões (128 simulado, 512 DeepFace Facenet512) */
  dimension: number;
  /** Nome do modelo usado para rastreabilidade */
  modelName: string;
  /** Provider que gerou o embedding */
  provider: "simulated" | "deepface" | "insightface";
  /** Tempo de processamento em ms */
  processingMs: number;
}

export interface FaceEmbeddingProvider {
  /**
   * Gera embedding facial a partir de uma imagem em base64.
   * @param imageBase64 String base64 pura (sem prefixo data:image/...)
   * @param imageKey    Chave S3 da imagem (usado como seed no simulado)
   * @throws Error se a face não for detectada ou o serviço estiver indisponível
   */
  generateEmbedding(imageBase64: string, imageKey: string): Promise<EmbeddingResult>;

  /**
   * Verifica se o provider está disponível e operacional.
   */
  healthCheck(): Promise<{ healthy: boolean; detail: string }>;

  /**
   * Threshold de distância cosseno recomendado para este provider.
   * Distância < threshold → faces são da mesma pessoa.
   */
  readonly threshold: number;

  readonly name: string;
}

// ─── Simulated Provider ──────────────────────────────────────────────────────

export class SimulatedProvider implements FaceEmbeddingProvider {
  readonly name = "simulated";
  readonly threshold = 0.40;

  async generateEmbedding(imageBase64: string, imageKey: string): Promise<EmbeddingResult> {
    const t0 = Date.now();
    const seed = imageKey + imageBase64.substring(0, 100);
    const embedding = this._generate(seed);
    return {
      embedding,
      dimension: embedding.length,
      modelName: "Facenet-Simulated-128d",
      provider: "simulated",
      processingMs: Date.now() - t0,
    };
  }

  async healthCheck() {
    return { healthy: true, detail: "Simulated provider always available (dev/fallback mode)" };
  }

  private _generate(seed: string): number[] {
    const embedding: number[] = [];
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) & 0xffffffff;
    }
    for (let i = 0; i < 128; i++) {
      hash = (hash * 1664525 + 1013904223) & 0xffffffff;
      embedding.push(((hash & 0xffff) / 0xffff) * 2 - 1);
    }
    const norm = Math.sqrt(embedding.reduce((s, v) => s + v * v, 0));
    return embedding.map((v) => v / norm);
  }
}

// ─── DeepFace Provider ────────────────────────────────────────────────────────

export class DeepFaceProvider implements FaceEmbeddingProvider {
  readonly name = "deepface";
  readonly threshold = 0.30;
  private readonly serviceUrl: string;
  private readonly timeoutMs: number;

  constructor(serviceUrl?: string, timeoutMs = 10_000) {
    this.serviceUrl = serviceUrl ?? process.env.DEEPFACE_SERVICE_URL ?? "http://localhost:8001";
    this.timeoutMs = timeoutMs;
  }

  async generateEmbedding(imageBase64: string, _imageKey: string): Promise<EmbeddingResult> {
    const t0 = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.serviceUrl}/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: imageBase64 }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = await response.text().catch(() => response.statusText);
        throw new Error(`DeepFace service error ${response.status}: ${err}`);
      }

      const data = await response.json() as {
        embedding: number[];
        model_name: string;
        dimension: number;
      };

      return {
        embedding: data.embedding,
        dimension: data.dimension,
        modelName: data.model_name,
        provider: "deepface",
        processingMs: Date.now() - t0,
      };
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`DeepFace service timeout after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async healthCheck(): Promise<{ healthy: boolean; detail: string }> {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5_000);
      const response = await fetch(`${this.serviceUrl}/health`, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) return { healthy: false, detail: `HTTP ${response.status}` };
      const data = await response.json() as { status: string; model: string };
      return { healthy: true, detail: `${data.model} — ${data.status}` };
    } catch (err: unknown) {
      return { healthy: false, detail: err instanceof Error ? err.message : "Unreachable" };
    }
  }
}

// ─── Factory ─────────────────────────────────────────────────────────────────

let _providerInstance: FaceEmbeddingProvider | null = null;

/**
 * Retorna o provider configurado via FACE_ENGINE env var.
 * Singleton — instanciado uma vez por processo.
 *
 * Fallback automático: se DeepFace não responder no healthCheck,
 * o router deve capturar o erro e usar SimulatedProvider como fallback.
 */
export function getEmbeddingProvider(): FaceEmbeddingProvider {
  if (_providerInstance) return _providerInstance;

  const engine = (process.env.FACE_ENGINE ?? "simulated").toLowerCase();

  switch (engine) {
    case "deepface":
      _providerInstance = new DeepFaceProvider();
      break;
    case "insightface":
      // Placeholder — implementar quando migrar para produto comercial
      console.warn("[FaceProvider] InsightFace não implementado, usando SimulatedProvider");
      _providerInstance = new SimulatedProvider();
      break;
    default:
      _providerInstance = new SimulatedProvider();
  }

  console.log(`[FaceProvider] Engine: ${engine} → ${_providerInstance.name} (threshold: ${_providerInstance.threshold})`);
  return _providerInstance;
}

/** Força reinicialização do provider (útil em testes) */
export function resetProviderInstance(): void {
  _providerInstance = null;
}

/** Calcula distância cosseno entre dois embeddings */
export function cosineDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) return 2;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 2;
  return 1 - dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
