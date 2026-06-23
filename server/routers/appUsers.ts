import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createAuditLog, createAppUser, deleteAppUser, getAppUserById, listAppUsers, updateAppUser } from "../db";
import { protectedProcedure, router } from "../_core/trpc";

export const appUsersRouter = router({
  list: protectedProcedure
    .input(z.object({ status: z.string().optional(), search: z.string().optional() }).optional())
    .query(async ({ input }) => {
      return listAppUsers(input);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const user = await getAppUserById(input.id);
      if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });
      return user;
    }),

  create: protectedProcedure
    .input(z.object({
      name: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
      email: z.string().email("E-mail inválido").optional().or(z.literal("")),
      employeeCode: z.string().optional(),
      department: z.string().optional(),
      jobRole: z.string().optional(),
      accessRole: z.enum(["Admin", "Operador", "Auditor"]).default("Operador"),
      consentAccepted: z.boolean(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      if (!input.consentAccepted) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Consentimento LGPD é obrigatório para cadastro" });
      }
      await createAppUser({
        name: input.name,
        email: input.email || null,
        employeeCode: input.employeeCode || null,
        department: input.department || null,
        jobRole: input.jobRole || null,
        accessRole: input.accessRole,
        status: "ativo",
        consentAccepted: true,
        consentAcceptedAt: new Date(),
        notes: input.notes || null,
      });
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "CREATE_APP_USER",
        entityType: "app_user",
        details: `Usuário "${input.name}" cadastrado`,
      });
      return { success: true };
    }),

  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      name: z.string().min(2).optional(),
      email: z.string().email().optional().or(z.literal("")),
      employeeCode: z.string().optional(),
      department: z.string().optional(),
      jobRole: z.string().optional(),
      accessRole: z.enum(["Admin", "Operador", "Auditor"]).optional(),
      status: z.enum(["ativo", "inativo"]).optional(),
      notes: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getAppUserById(input.id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });
      const { id, ...data } = input;
      await updateAppUser(id, data);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "UPDATE_APP_USER",
        entityType: "app_user",
        entityId: id,
        details: `Usuário "${existing.name}" atualizado`,
      });
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getAppUserById(input.id);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Usuário não encontrado" });
      await deleteAppUser(input.id);
      await createAuditLog({
        performedByUserId: ctx.user?.id,
        performedByName: ctx.user?.name ?? null,
        action: "DELETE_APP_USER",
        entityType: "app_user",
        entityId: input.id,
        details: `Usuário "${existing.name}" excluído`,
      });
      return { success: true };
    }),
});
