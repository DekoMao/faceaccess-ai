import { z } from "zod";
import { createAccessLog, getSyncSnapshot, listDevices, updateDevice } from "../db";
import { publicProcedure, router } from "../_core/trpc";

export const syncRouter = router({
  // GET /sync/snapshot — retorna snapshot completo para Edge Agent
  snapshot: publicProcedure.query(async () => {
    const snapshot = await getSyncSnapshot();
    return {
      ...snapshot,
      generatedAt: new Date().toISOString(),
      version: "1.0",
    };
  }),

  // POST /sync/logs — Edge Agent envia logs coletados offline
  logs: publicProcedure
    .input(z.object({
      deviceCode: z.string(),
      logs: z.array(z.object({
        appUserId: z.number().optional().nullable(),
        decision: z.enum(["autorizado", "negado", "erro"]),
        distance: z.number().optional().nullable(),
        threshold: z.number().optional().nullable(),
        reason: z.string().optional().nullable(),
        occurredAt: z.string(),
      })),
    }))
    .mutation(async ({ input }) => {
      // Localizar dispositivo pelo código
      const allDevices = await listDevices();
      const device = allDevices.find((d) => d.code === input.deviceCode);

      for (const log of input.logs) {
        await createAccessLog({
          appUserId: log.appUserId ?? null,
          deviceId: device?.id ?? null,
          decision: log.decision,
          distance: log.distance ?? null,
          threshold: log.threshold ?? null,
          reason: log.reason ?? null,
          isOnline: false, // logs do Edge são offline
        });
      }

      // Atualizar timestamp de sincronização do dispositivo
      if (device) {
        await updateDevice(device.id, { lastSyncAt: new Date(), status: "online" });
      }

      return { success: true, processed: input.logs.length };
    }),
});
