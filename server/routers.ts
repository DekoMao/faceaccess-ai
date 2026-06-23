import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { appUsersRouter } from "./routers/appUsers";
import { facesRouter } from "./routers/faces";
import { devicesRouter } from "./routers/devices";
import { permissionsRouter } from "./routers/permissions";
import { accessRouter } from "./routers/access";
import { syncRouter } from "./routers/sync";
import { dashboardRouter } from "./routers/dashboard";
import { reportsRouter } from "./routers/reports";
import { faceEngineRouter } from "./routers/faceEngine";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // Módulo: Usuários do sistema de acesso (pessoas cadastradas)
  appUsers: appUsersRouter,

  // Módulo: Faces e embeddings biométricos
  faces: facesRouter,

  // Módulo: Dispositivos (câmeras, catracas, leitores)
  devices: devicesRouter,

  // Módulo: Permissões (usuário × dispositivo × horário)
  permissions: permissionsRouter,

  // Módulo: Verificação facial e logs de acesso
  access: accessRouter,

  // Módulo: Sincronização Cloud ↔ Edge
  sync: syncRouter,

  // Módulo: Dashboard e métricas
  dashboard: dashboardRouter,

  // Módulo: Relatórios e exportação
  reports: reportsRouter,
  // Módulo: Motor facial — health, status e regeneração de embeddings
  faceEngine: faceEngineRouter,
});

export type AppRouter = typeof appRouter;
