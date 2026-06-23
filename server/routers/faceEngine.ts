/**
 * FaceAccess AI — Router de Configuração e Health do Motor Facial
 *
 * Expõe endpoints para:
 * - Verificar o status do motor facial ativo (health check)
 * - Listar os providers disponíveis e seus thresholds
 * - Regenerar todos os embeddings com o provider atual
 */
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getEmbeddingProvider, SimulatedProvider, DeepFaceProvider } from "../faceProviders";
import { createAuditLog, listAllEmbeddingsForRegeneration } from "../db";
import { storagePut } from "../storage";

export const faceEngineRouter = router({
  /**
   * Retorna o status do motor facial ativo e dos providers disponíveis.
   */
  status: protectedProcedure.query(async ({ ctx }) => {
    const provider = getEmbeddingProvider();
    const health = await provider.healthCheck();

    // Verificar DeepFace mesmo que não seja o ativo
    const deepfaceHealth = provider.name === "deepface"
      ? health
      : await new DeepFaceProvider().healthCheck();

    return {
      activeEngine: provider.name,
      activeThreshold: provider.threshold,
      health: {
        healthy: health.healthy,
        detail: health.detail,
      },
      providers: [
        {
          name: "simulated",
          label: "Simulado (Dev/Fallback)",
          threshold: 0.40,
          available: true,
          detail: "Sempre disponível — não requer infraestrutura externa",
          recommended: false,
        },
        {
          name: "deepface",
          label: "DeepFace (Facenet512)",
          threshold: 0.30,
          available: deepfaceHealth.healthy,
          detail: deepfaceHealth.detail,
          recommended: true,
        },
        {
          name: "insightface",
          label: "InsightFace / ArcFace (Comercial)",
          threshold: 0.25,
          available: false,
          detail: "Migração futura — requer licença comercial",
          recommended: false,
        },
      ],
      envVar: "FACE_ENGINE",
      currentEnvValue: process.env.FACE_ENGINE ?? "simulated",
    };
  }),

  /**
   * Regenera todos os embeddings usando o provider ativo.
   * Operação crítica — requer papel Admin.
   */
  regenerateAll: protectedProcedure.mutation(async ({ ctx }) => {
    if (ctx.user?.role !== "admin") {
      throw new Error("Apenas administradores podem regenerar embeddings");
    }

    const provider = getEmbeddingProvider();
    const health = await provider.healthCheck();
    if (!health.healthy) {
      throw new Error(`Motor facial indisponível: ${health.detail}`);
    }

    const allEmbeddings = await listAllEmbeddingsForRegeneration();
    if (!allEmbeddings || allEmbeddings.length === 0) {
      return { success: true, processed: 0, failed: 0, message: "Nenhum embedding encontrado para regenerar" };
    }

    let processed = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const row of allEmbeddings) {
      try {
        // Buscar a imagem do S3 via storageGet
        const { storageGet } = await import("../storage");
        const { url: imageUrl } = await storageGet(row.imageKey);
        const imageResponse = await fetch(imageUrl);
        if (!imageResponse.ok) throw new Error(`HTTP ${imageResponse.status} ao buscar imagem`);
        const imageBuffer = await imageResponse.arrayBuffer();
        const imageBase64 = Buffer.from(imageBuffer).toString("base64");

        const result = await provider.generateEmbedding(imageBase64, row.imageKey);

        // Atualizar o embedding no banco com campos corretos do schema
        const { getDb } = await import("../db");
        const { faceEmbeddings } = await import("../../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const db = await getDb();
        if (db) {
          await db.update(faceEmbeddings)
            .set({
              embeddingJson: JSON.stringify(result.embedding),
              modelName: result.modelName,
              embeddingDimension: result.dimension,
            })
            .where(eq(faceEmbeddings.id, row.embeddingId));
        }
        processed++;
      } catch (err) {
        failed++;
        errors.push(`Face #${row.faceId}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    await createAuditLog({
      performedByUserId: ctx.user?.id,
      performedByName: ctx.user?.name ?? null,
      action: "REGENERATE_EMBEDDINGS",
      entityType: "face_embeddings",
      details: `Regeneração em lote: ${processed} sucesso, ${failed} falhas | Provider: ${provider.name} | Threshold: ${provider.threshold}`,
      severity: failed > 0 ? "warning" : "info",
    });

    return {
      success: failed === 0,
      processed,
      failed,
      provider: provider.name,
      threshold: provider.threshold,
      errors: errors.slice(0, 10), // Limitar a 10 erros no retorno
      message: `${processed} embeddings regenerados com ${provider.name}. ${failed > 0 ? `${failed} falhas.` : ""}`,
    };
  }),
});
