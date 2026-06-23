import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createAuditLog, createFace, createFaceEmbedding, deleteFace, getFaceById, listFacesByUser, listEmbeddingsByUser } from "../db";
import { protectedProcedure, router } from "../_core/trpc";
import { storagePut } from "../storage";

/**
 * Gera um embedding facial simulado (128 dimensões).
 * Em produção, substituir por chamada ao DeepFace/InsightFace.
 * O embedding é determinístico por imageKey para consistência nos testes.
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
  // Normalizar para vetor unitário (cosine similarity)
  const norm = Math.sqrt(embedding.reduce((s, v) => s + v * v, 0));
  return embedding.map((v) => v / norm);
}

/**
 * Calcula distância cosseno entre dois embeddings.
 * Retorna valor entre 0 (idêntico) e 2 (oposto).
 */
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

export const facesRouter = router({
  listByUser: protectedProcedure
    .input(z.object({ appUserId: z.number() }))
    .query(async ({ input }) => {
      const faceList = await listFacesByUser(input.appUserId);
      const embeddings = await listEmbeddingsByUser(input.appUserId);
      return faceList.map((f) => ({
        ...f,
        hasEmbedding: embeddings.some((e) => e.faceId === f.id),
      }));
    }),

  upload: protectedProcedure
    .input(z.object({
      appUserId: z.number(),
      // Base64 da imagem com prefixo data:image/...;base64,...
      imageBase64: z.string().min(100, "Imagem inválida"),
      fileName: z.string().default("face.jpg"),
    }))
    .mutation(async ({ input, ctx }) => {
      // Validar formato base64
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
      const newFace = faceList[0]; // mais recente
      if (!newFace) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Erro ao recuperar face cadastrada" });

      // Gerar e persistir embedding
      const embedding = generateEmbedding(key + base64Data.substring(0, 100));

      await createFaceEmbedding({
        faceId: newFace.id,
        appUserId: input.appUserId,
        embeddingJson: JSON.stringify(embedding),
        embeddingDimension: embedding.length,
        modelName: "Facenet-Simulated",
      });

      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "UPLOAD_FACE",
        entityType: "face",
        entityId: newFace.id,
        details: `Face cadastrada para usuário ID ${input.appUserId}`,
      });

      return { success: true, faceId: newFace.id, imageUrl: url, embeddingGenerated: true };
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
});
