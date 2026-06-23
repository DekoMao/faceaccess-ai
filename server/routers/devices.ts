import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createAuditLog, createDevice, deleteDevice, getDeviceById, listDevices, updateDevice } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const devicesRouter = router({
  list: protectedProcedure.query(async () => {
    return listDevices();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const device = await getDeviceById(input.id);
      if (!device) throw new TRPCError({ code: "NOT_FOUND", message: "Dispositivo não encontrado" });
      return device;
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
      code: z.string().min(2, "Código deve ter ao menos 2 caracteres"),
      location: z.string().optional(),
      deviceType: z.enum(["camera", "catraca", "leitor", "outro"]).default("camera"),
    }))
    .mutation(async ({ input, ctx }) => {
      await createDevice(input);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "CREATE_DEVICE",
        entityType: "device",
        details: `Dispositivo "${input.name}" (${input.code}) cadastrado`,
      });
      return { success: true };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(2).optional(),
      code: z.string().min(2).optional(),
      location: z.string().optional(),
      deviceType: z.enum(["camera", "catraca", "leitor", "outro"]).optional(),
      status: z.enum(["online", "offline", "manutencao"]).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getDeviceById(input.id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Dispositivo não encontrado" });
      const { id, ...data } = input;
      await updateDevice(id, data);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "UPDATE_DEVICE",
        entityType: "device",
        entityId: id,
        details: `Dispositivo "${existing.name}" atualizado`,
      });
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getDeviceById(input.id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Dispositivo não encontrado" });
      await deleteDevice(input.id);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "DELETE_DEVICE",
        entityType: "device",
        entityId: input.id,
        details: `Dispositivo "${existing.name}" excluído`,
      });
      return { success: true };
    }),

  // Simular heartbeat de dispositivo (Edge Agent chama este endpoint)
  heartbeat: protectedProcedure
    .input(z.object({ code: z.string() }))
    .mutation(async ({ input }) => {
      const db_devices = await listDevices();
      const device = db_devices.find((d) => d.code === input.code);
      if (!device) throw new TRPCError({ code: "NOT_FOUND", message: "Dispositivo não encontrado" });
      await updateDevice(device.id, { status: "online", lastSyncAt: new Date() });
      return { success: true };
    }),
});
