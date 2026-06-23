import { z } from "zod";
import {
  createAccessLog,
  getAppUserById,
  getDeviceById,
  getPermissionsByUser,
  listAccessLogs,
  listActiveEmbeddings,
} from "../db";
import { cosineDistance } from "../faceProviders/index";
import { getEmbeddingProvider } from "../faceProviders/index";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { storagePut } from "../storage";

/**
 * Verifica se a permissão é válida no momento atual.
 * Regras: status ativo, dentro do período de validade, dia da semana permitido, dentro da janela de horário.
 */
export function isPermissionValid(permission: {
  status: string;
  validFrom: Date | null;
  validUntil: Date | null;
  allowedDays: string | null;
  timeWindowStart: string | null;
  timeWindowEnd: string | null;
}, now = new Date()): boolean {
  if (permission.status !== "ativo") return false;
  if (permission.validFrom && now < permission.validFrom) return false;
  if (permission.validUntil && now > permission.validUntil) return false;

  if (permission.allowedDays) {
    const dayOfWeek = now.getDay();
    const dayNum = dayOfWeek === 0 ? 7 : dayOfWeek;
    const allowed = permission.allowedDays.split(",").map(Number);
    if (!allowed.includes(dayNum)) return false;
  }

  if (permission.timeWindowStart && permission.timeWindowEnd) {
    const [sh, sm] = permission.timeWindowStart.split(":").map(Number);
    const [eh, em] = permission.timeWindowEnd.split(":").map(Number);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const startMinutes = (sh ?? 0) * 60 + (sm ?? 0);
    const endMinutes = (eh ?? 23) * 60 + (em ?? 59);
    if (currentMinutes < startMinutes || currentMinutes > endMinutes) return false;
  }

  return true;
}

export const accessRouter = router({
  verify: publicProcedure
    .input(z.object({
      imageBase64: z.string().min(100, "Imagem inválida"),
      deviceId: z.number().optional(),
      fileName: z.string().default("capture.jpg"),
    }))
    .mutation(async ({ input }) => {
      const provider = getEmbeddingProvider();
      const THRESHOLD = provider.threshold;

      const match = input.imageBase64.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/);
      if (!match) {
        await createAccessLog({ decision: "erro", reason: "Formato de imagem inválido", deviceId: input.deviceId });
        return { decision: "erro" as const, reason: "Formato de imagem inválido", threshold: THRESHOLD };
      }

      const mimeType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, "base64");

      let capturedImageUrl: string | null = null;
      let capturedImageKey: string | null = null;
      try {
        const key = `captures/${Date.now()}_${input.fileName}`;
        const { url } = await storagePut(key, buffer, mimeType);
        capturedImageUrl = url;
        capturedImageKey = key;
      } catch (_) { /* não bloquear verificação por falha de storage */ }

      const allEmbeddings = await listActiveEmbeddings();
      if (allEmbeddings.length === 0) {
        await createAccessLog({
          decision: "negado", reason: "Nenhum embedding cadastrado na base",
          deviceId: input.deviceId, capturedImageKey, capturedImageUrl, threshold: THRESHOLD,
        });
        return { decision: "negado" as const, reason: "Nenhum embedding cadastrado na base", threshold: THRESHOLD };
      }

      // Gerar embedding da imagem capturada via provider configurado
      let capturedEmbedding: number[];
      try {
        const result = await provider.generateEmbedding(base64Data, `capture_${Date.now()}`);
        capturedEmbedding = result.embedding;
      } catch (err) {
        // Fallback para SimulatedProvider se o motor real falhar
        console.warn(`[FaceProvider] ${provider.name} falhou na verificação, usando fallback:`, err);
        const { SimulatedProvider } = await import("../faceProviders/index");
        const fallback = new SimulatedProvider();
        const result = await fallback.generateEmbedding(base64Data, `capture_${Date.now()}`);
        capturedEmbedding = result.embedding;
      }

      let bestAppUserId: number | null = null;
      let bestDistance = Infinity;

      for (const emb of allEmbeddings) {
        try {
          const storedEmbedding: number[] = JSON.parse(emb.embeddingJson);
          const distance = cosineDistance(capturedEmbedding, storedEmbedding);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestAppUserId = emb.appUserId;
          }
        } catch (_) { continue; }
      }

      if (bestAppUserId === null || bestDistance > THRESHOLD) {
        await createAccessLog({
          decision: "negado",
          reason: `Distância ${bestDistance.toFixed(4)} acima do threshold ${THRESHOLD}`,
          distance: bestDistance === Infinity ? null : bestDistance,
          threshold: THRESHOLD,
          deviceId: input.deviceId, capturedImageKey, capturedImageUrl,
        });
        return {
          decision: "negado" as const,
          reason: "Face não reconhecida",
          distance: bestDistance === Infinity ? null : bestDistance,
          threshold: THRESHOLD,
        };
      }

      const appUser = await getAppUserById(bestAppUserId);
      if (!appUser || appUser.status !== "ativo") {
        await createAccessLog({
          decision: "negado", reason: "Usuário inativo ou não encontrado",
          appUserId: bestAppUserId, distance: bestDistance, threshold: THRESHOLD,
          deviceId: input.deviceId, capturedImageKey, capturedImageUrl,
        });
        return { decision: "negado" as const, reason: "Usuário inativo", distance: bestDistance, threshold: THRESHOLD };
      }

      if (input.deviceId) {
        const userPermissions = await getPermissionsByUser(bestAppUserId);
        const validPermission = userPermissions.find(
          (p) => p.deviceId === input.deviceId && isPermissionValid(p)
        );
        if (!validPermission) {
          await createAccessLog({
            decision: "negado", reason: "Sem permissão válida para este dispositivo/horário",
            appUserId: bestAppUserId, distance: bestDistance, threshold: THRESHOLD,
            deviceId: input.deviceId, capturedImageKey, capturedImageUrl,
          });
          return {
            decision: "negado" as const,
            reason: "Sem permissão válida para este dispositivo ou horário",
            distance: bestDistance,
            threshold: THRESHOLD,
            user: { id: appUser.id, name: appUser.name },
          };
        }
      }

      await createAccessLog({
        decision: "autorizado",
        reason: "Reconhecimento facial bem-sucedido",
        appUserId: bestAppUserId, distance: bestDistance, threshold: THRESHOLD,
        deviceId: input.deviceId, capturedImageKey, capturedImageUrl,
      });

      return {
        decision: "autorizado" as const,
        reason: "Acesso autorizado",
        distance: bestDistance,
        threshold: THRESHOLD,
        user: { id: appUser.id, name: appUser.name, department: appUser.department },
      };
    }),

  logs: protectedProcedure
    .input(z.object({
      appUserId: z.number().optional(),
      deviceId: z.number().optional(),
      decision: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
      limit: z.number().default(100),
      offset: z.number().default(0),
    }).optional())
    .query(async ({ input }) => {
      return listAccessLogs({
        appUserId: input?.appUserId,
        deviceId: input?.deviceId,
        decision: input?.decision,
        from: input?.from ? new Date(input.from) : undefined,
        to: input?.to ? new Date(input.to) : undefined,
        limit: input?.limit ?? 100,
        offset: input?.offset ?? 0,
      });
    }),
});
