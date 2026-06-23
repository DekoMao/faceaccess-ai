import { z } from "zod";
import { countAccessLogs, getDashboardMetrics, getAccessLogsByHour, listAuditLogs } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const dashboardRouter = router({
  metrics: protectedProcedure.query(async () => {
    return getDashboardMetrics();
  }),

  accessByHour: protectedProcedure
    .input(z.object({
      from: z.string().optional(),
      to: z.string().optional(),
    }).optional())
    .query(async ({ input }) => {
      const now = new Date();
      const from = input?.from ? new Date(input.from) : new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const to = input?.to ? new Date(input.to) : now;
      return getAccessLogsByHour(from, to);
    }),

  recentAudit: protectedProcedure
    .input(z.object({ limit: z.number().default(20) }).optional())
    .query(async ({ input }) => {
      return listAuditLogs(input?.limit ?? 20);
    }),

  summary: protectedProcedure
    .input(z.object({ from: z.string().optional(), to: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const now = new Date();
      const from = input?.from ? new Date(input.from) : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const to = input?.to ? new Date(input.to) : now;
      return countAccessLogs({ from, to });
    }),
});
