import { z } from "zod";
import { listAccessLogs, listAuditLogs } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const reportsRouter = router({
  accessLogs: protectedProcedure
    .input(z.object({
      appUserId: z.number().optional(),
      deviceId: z.number().optional(),
      decision: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
      limit: z.number().default(500),
      offset: z.number().default(0),
    }).optional())
    .query(async ({ input }) => {
      return listAccessLogs({
        appUserId: input?.appUserId,
        deviceId: input?.deviceId,
        decision: input?.decision,
        from: input?.from ? new Date(input.from) : undefined,
        to: input?.to ? new Date(input.to) : undefined,
        limit: input?.limit ?? 500,
        offset: input?.offset ?? 0,
      });
    }),

  // Exportação CSV — retorna string CSV para download no frontend
  exportCsv: protectedProcedure
    .input(z.object({
      appUserId: z.number().optional(),
      deviceId: z.number().optional(),
      decision: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
    }).optional())
    .query(async ({ input }) => {
      const logs = await listAccessLogs({
        appUserId: input?.appUserId,
        deviceId: input?.deviceId,
        decision: input?.decision,
        from: input?.from ? new Date(input.from) : undefined,
        to: input?.to ? new Date(input.to) : undefined,
        limit: 5000,
        offset: 0,
      });

      const header = "id,appUserId,deviceId,decision,distance,threshold,reason,isOnline,occurredAt";
      const rows = logs.map((l) =>
        [
          l.id,
          l.appUserId ?? "",
          l.deviceId ?? "",
          l.decision,
          l.distance?.toFixed(4) ?? "",
          l.threshold?.toFixed(4) ?? "",
          `"${(l.reason ?? "").replace(/"/g, '""')}"`,
          l.isOnline ? "sim" : "não",
          l.occurredAt.toISOString(),
        ].join(",")
      );

      return { csv: [header, ...rows].join("\n"), count: logs.length };
    }),

  auditLogs: protectedProcedure
    .input(z.object({ limit: z.number().default(200) }).optional())
    .query(async ({ input }) => {
      return listAuditLogs(input?.limit ?? 200);
    }),
});
