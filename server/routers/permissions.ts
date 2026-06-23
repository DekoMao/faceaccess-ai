import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createAuditLog, createPermission, deletePermission, getAppUserById, getDeviceById, listPermissions, updatePermission } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const permissionsRouter = router({
  list: protectedProcedure.query(async () => {
    return listPermissions();
  }),

  create: protectedProcedure
    .input(z.object({
      appUserId: z.number(),
      deviceId: z.number(),
      validFrom: z.string().optional().nullable(),
      validUntil: z.string().optional().nullable(),
      allowedDays: z.string().default("1,2,3,4,5"),
      timeWindowStart: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM").default("00:00"),
      timeWindowEnd: z.string().regex(/^\d{2}:\d{2}$/, "Formato HH:MM").default("23:59"),
    }))
    .mutation(async ({ input, ctx }) => {
      const user = await getAppUserById(input.appUserId);
      if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });
      const device = await getDeviceById(input.deviceId);
      if (!device) throw new TRPCError({ code: "NOT_FOUND", message: "Dispositivo não encontrado" });

      await createPermission({
        appUserId: input.appUserId,
        deviceId: input.deviceId,
        validFrom: input.validFrom ? new Date(input.validFrom) : null,
        validUntil: input.validUntil ? new Date(input.validUntil) : null,
        allowedDays: input.allowedDays,
        timeWindowStart: input.timeWindowStart,
        timeWindowEnd: input.timeWindowEnd,
      });

      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "CREATE_PERMISSION",
        entityType: "permission",
        details: `Permissão criada: usuário "${user.name}" → dispositivo "${device.name}"`,
      });
      return { success: true };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      allowedDays: z.string().optional(),
      timeWindowStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      timeWindowEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      validFrom: z.string().optional().nullable(),
      validUntil: z.string().optional().nullable(),
      status: z.enum(["ativo", "inativo"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { id, validFrom, validUntil, ...rest } = input;
      const data: Record<string, unknown> = { ...rest };
      if (validFrom !== undefined) data.validFrom = validFrom ? new Date(validFrom) : null;
      if (validUntil !== undefined) data.validUntil = validUntil ? new Date(validUntil) : null;
      await updatePermission(id, data);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "UPDATE_PERMISSION",
        entityType: "permission",
        entityId: id,
        details: `Permissão ID ${id} atualizada`,
      });
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      await deletePermission(input.id);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "DELETE_PERMISSION",
        entityType: "permission",
        entityId: input.id,
        details: `Permissão ID ${input.id} excluída`,
      });
      return { success: true };
    }),
});
