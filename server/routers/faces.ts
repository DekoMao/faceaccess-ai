import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  createAuditLog,
  createFace,
  createFaceEmbedding,
  deleteFace,
  getFaceById,
  listFacesByUser,
  listEmbeddingsByUser,
  listAllEmbeddingsForRegeneration,
  getDb,
} from "../db";
import { protectedProcedure, router } from "../_core/trpc";
import { storagePut, storageGet } from "../storage";
import { getEmbeddingProvider, cosineDistance } from "../faceProviders/index";
import { faceEmbeddings } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * @deprecated Use getEmbeddingProvider().generateEmbedding() em vez desta função.
 * Mantida apenas para compatibilidade com testes existentes.
 */
export function generateEmbedding(seed: string): number[] {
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

export { cosineDistance };

export const facesRouter = router({
  listByUser: protectedProcedure
    .input(z.object({ appUserId: z.number() }))
    .query(async ({ input }) => {
      const faceList = await listFacesByUser(input.appUserId);
      const embeddings = await listEmbeddingsByUser(input.appUserId);
      return faceList.map((f) => ({
        ...f,
        hasEmbedding: embeddings.some((e) => e.faceId === f.id),
        embeddingModel: embeddings.find((e) => e.faceId === f.id)?.modelName ?? null,
      }));
    }),

  upload: protectedProcedure
    .input(z.object({
      appUserId: z.number(),
      imageBase64: z.string().min(100, "Imagem inválida"),
      fileName: z.string().default("face.jpg"),
    }))
    .mutation(async ({ input, ctx }) => {
      const match = input.imageBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/);
      if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "Formato de imagem inválido. Use JPEG, PNG ou WebP." });

      const mimeType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, "base64");

      if (buffer.length > 5 * 1024 * 1024) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Imagem muito grande. Máximo 5MB." });
      }

      // Upload para S3
      const key = `faces/${input.appUserId}/${Date.now()}_${input.fileName}`;
      const { url } = await storagePut(key, buffer, mimeType);

      // Persistir face
      await createFace({ appUserId: input.appUserId, imageKey: key, imageUrl: url });

      // Buscar ID da face recém-criada
      const faceList = await listFacesByUser(input.appUserId);
      const newFace = faceList[0];
      if (!newFace) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao recuperar face cadastrada" });

      // Gerar embedding via provider configurado (com fallback automático)
      const provider = getEmbeddingProvider();
      let embeddingResult;
      let usedProvider = provider.name;

      try {
        embeddingResult = await provider.generateEmbedding(base64Data, key);
      } catch (err) {
        // Fallback para SimulatedProvider se o motor real falhar
        console.warn(`[FaceProvider] ${provider.name} falhou, usando fallback simulado:`, err);
        const { SimulatedProvider } = await import("../faceProviders/index");
        const fallback = new SimulatedProvider();
        embeddingResult = await fallback.generateEmbedding(base64Data, key);
        usedProvider = `${provider.name}→simulated(fallback)`;
      }

      await createFaceEmbedding({
        faceId: newFace.id,
        appUserId: input.appUserId,
        embeddingJson: JSON.stringify(embeddingResult.embedding),
        embeddingDimension: embeddingResult.dimension,
        modelName: embeddingResult.modelName,
      });

      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "UPLOAD_FACE",
        entityType: "face",
        entityId: newFace.id,
        details: `Face cadastrada para usuário ID ${input.appUserId} | Motor: ${usedProvider} | Modelo: ${embeddingResult.modelName} | Dim: ${embeddingResult.dimension} | Tempo: ${embeddingResult.processingMs}ms`,
      });

      return {
        success: true,
        faceId: newFace.id,
        imageUrl: url,
        embeddingGenerated: true,
        embeddingModel: embeddingResult.modelName,
        embeddingDimension: embeddingResult.dimension,
        provider: usedProvider,
        processingMs: embeddingResult.processingMs,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const face = await getFaceById(input.id);
      if (!face) throw new TRPCError({ code: "NOT_FOUND", message: "Face não encontrada" });
      await deleteFace(input.id);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "DELETE_FACE",
        entityType: "face",
        entityId: input.id,
        details: `Face ID ${input.id} excluída`,
      });
      return { success: true };
    }),

  /**
   * Regera todos os embeddings usando o motor facial atual.
   * Útil após trocar de provider (ex: simulated → deepface) ou modelo.
   *
   * LGPD: Este endpoint constitui novo processamento de dados biométricos.
   * Requer papel Admin e registra evento de auditoria detalhado.
   */
  regenerateEmbeddings: protectedProcedure
    .input(z.object({
      dryRun: z.boolean().default(false),
    }).optional())
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        throw new TRPCError({ code: "FORBIDDEN", message: "Apenas administradores podem reger embeddings" });
      }

      const provider = getEmbeddingProvider();
      const allEmbeddings = await listAllEmbeddingsForRegeneration();

      if (input?.dryRun) {
        return {
          dryRun: true,
          totalEmbeddings: allEmbeddings.length,
          provider: provider.name,
          model: provider.name === "deepface" ? "Facenet512" : "Facenet-Simulated-128d",
          threshold: provider.threshold,
        };
      }

      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Banco de dados indisponível" });

      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const emb of allEmbeddings) {
        try {
          // Obter imagem do S3 via presigned URL
          const { url: imageUrl } = await storageGet(emb.imageKey);
          const response = await fetch(imageUrl);
          if (!response.ok) throw new Error(`S3 retornou ${response.status}`);
          const arrayBuffer = await response.arrayBuffer();
          const base64Data = Buffer.from(arrayBuffer).toString("base64");

          const result = await provider.generateEmbedding(base64Data, emb.imageKey);

          await db.update(faceEmbeddings)
            .set({
              embeddingJson: JSON.stringify(result.embedding),
              embeddingDimension: result.dimension,
              modelName: result.modelName,
            })
            .where(eq(faceEmbeddings.id, emb.embeddingId));

          succeeded++;
        } catch (err) {
          failed++;
          errors.push(`Embedding ID ${emb.embeddingId}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "REGENERATE_EMBEDDINGS",
        entityType: "face_embeddings",
        entityId: null,
        details: `Regeneração de embeddings | Provider: ${provider.name} | Total: ${allEmbeddings.length} | Sucesso: ${succeeded} | Falha: ${failed}`,
      });

      return {
        success: true,
        provider: provider.name,
        threshold: provider.threshold,
        total: allEmbeddings.length,
        succeeded,
        failed,
        errors: errors.slice(0, 10), // limitar erros no response
      };
    }),

  /** Retorna o status do motor facial atual */
  engineStatus: protectedProcedure
    .query(async () => {
      const provider = getEmbeddingProvider();
      const health = await provider.healthCheck();
      return {
        engine: provider.name,
        threshold: provider.threshold,
        healthy: health.healthy,
        detail: health.detail,
      };
    }),
});
