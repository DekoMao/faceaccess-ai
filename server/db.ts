import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  AppUser,
  InsertAppUser,
  InsertUser,
  accessLogs,
  appUsers,
  auditLogs,
  devices,
  faceEmbeddings,
  faces,
  permissions,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Auth Users (Manus OAuth) ─────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── App Users ────────────────────────────────────────────────────────────────
export async function listAppUsers(filters?: { status?: string; search?: string }) {
  const db = await getDb();
  if (!db) return [];
  let query = db.select().from(appUsers).$dynamic();
  const conditions = [];
  if (filters?.status) conditions.push(eq(appUsers.status, filters.status as AppUser["status"]));
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(desc(appUsers.createdAt));
}

export async function getAppUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(appUsers).where(eq(appUsers.id, id)).limit(1);
  return result[0];
}

export async function createAppUser(data: InsertAppUser) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(appUsers).values(data);
  return result[0];
}

export async function updateAppUser(id: number, data: Partial<InsertAppUser>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(appUsers).set(data).where(eq(appUsers.id, id));
}

export async function deleteAppUser(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(appUsers).where(eq(appUsers.id, id));
}

// ─── Faces ────────────────────────────────────────────────────────────────────
export async function listFacesByUser(appUserId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faces).where(and(eq(faces.appUserId, appUserId), eq(faces.status, "ativo"))).orderBy(desc(faces.createdAt));
}

export async function createFace(data: { appUserId: number; imageKey: string; imageUrl: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(faces).values({ ...data, status: "ativo" });
  return result[0];
}

export async function getFaceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(faces).where(eq(faces.id, id)).limit(1);
  return result[0];
}

export async function deleteFace(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(faces).set({ status: "inativo" }).where(eq(faces.id, id));
}

// ─── Face Embeddings ──────────────────────────────────────────────────────────
export async function createFaceEmbedding(data: {
  faceId: number; appUserId: number; embeddingJson: string; embeddingDimension: number; modelName?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(faceEmbeddings).values({ ...data, modelName: data.modelName ?? "Facenet", status: "ativo" });
}

export async function listActiveEmbeddings() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faceEmbeddings).where(eq(faceEmbeddings.status, "ativo"));
}

export async function listEmbeddingsByUser(appUserId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(faceEmbeddings).where(and(eq(faceEmbeddings.appUserId, appUserId), eq(faceEmbeddings.status, "ativo")));
}

// ─── Devices ──────────────────────────────────────────────────────────────────
export async function listDevices() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(devices).orderBy(desc(devices.createdAt));
}

export async function getDeviceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(devices).where(eq(devices.id, id)).limit(1);
  return result[0];
}

export async function createDevice(data: { name: string; code: string; location?: string; deviceType?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(devices).values({ ...data, status: "offline" } as any);
}

export async function updateDevice(id: number, data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(devices).set(data as any).where(eq(devices.id, id));
}

export async function deleteDevice(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(devices).where(eq(devices.id, id));
}

// ─── Permissions ──────────────────────────────────────────────────────────────
export async function listPermissions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(permissions).orderBy(desc(permissions.createdAt));
}

export async function getPermissionsByUser(appUserId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(permissions).where(and(eq(permissions.appUserId, appUserId), eq(permissions.status, "ativo")));
}

export async function createPermission(data: {
  appUserId: number; deviceId: number; validFrom?: Date | null; validUntil?: Date | null;
  allowedDays?: string; timeWindowStart?: string; timeWindowEnd?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(permissions).values({ ...data, status: "ativo" } as any);
}

export async function updatePermission(id: number, data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(permissions).set(data as any).where(eq(permissions.id, id));
}

export async function deletePermission(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(permissions).where(eq(permissions.id, id));
}

// ─── Access Logs ──────────────────────────────────────────────────────────────
export async function createAccessLog(data: {
  appUserId?: number | null; deviceId?: number | null; decision: "autorizado" | "negado" | "erro";
  distance?: number | null; threshold?: number | null; reason?: string | null;
  capturedImageKey?: string | null; capturedImageUrl?: string | null; isOnline?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(accessLogs).values({ ...data, isOnline: data.isOnline ?? true } as any);
}

export async function listAccessLogs(filters?: {
  appUserId?: number; deviceId?: number; decision?: string;
  from?: Date; to?: Date; limit?: number; offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.appUserId) conditions.push(eq(accessLogs.appUserId, filters.appUserId));
  if (filters?.deviceId) conditions.push(eq(accessLogs.deviceId, filters.deviceId));
  if (filters?.decision) conditions.push(eq(accessLogs.decision, filters.decision as any));
  if (filters?.from) conditions.push(gte(accessLogs.occurredAt, filters.from));
  if (filters?.to) conditions.push(lte(accessLogs.occurredAt, filters.to));
  let query = db.select().from(accessLogs).$dynamic();
  if (conditions.length > 0) query = query.where(and(...conditions));
  return query.orderBy(desc(accessLogs.occurredAt)).limit(filters?.limit ?? 100).offset(filters?.offset ?? 0);
}

export async function countAccessLogs(filters?: { from?: Date; to?: Date }) {
  const db = await getDb();
  if (!db) return { total: 0, autorizado: 0, negado: 0, erro: 0 };
  const conditions = [];
  if (filters?.from) conditions.push(gte(accessLogs.occurredAt, filters.from));
  if (filters?.to) conditions.push(lte(accessLogs.occurredAt, filters.to));
  const base = conditions.length > 0 ? and(...conditions) : undefined;
  const [totalRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(accessLogs).where(base);
  const [autRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(accessLogs).where(base ? and(base, eq(accessLogs.decision, "autorizado")) : eq(accessLogs.decision, "autorizado"));
  const [negRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(accessLogs).where(base ? and(base, eq(accessLogs.decision, "negado")) : eq(accessLogs.decision, "negado"));
  return {
    total: Number(totalRes?.count ?? 0),
    autorizado: Number(autRes?.count ?? 0),
    negado: Number(negRes?.count ?? 0),
    erro: Number(totalRes?.count ?? 0) - Number(autRes?.count ?? 0) - Number(negRes?.count ?? 0),
  };
}

export async function getAccessLogsByHour(from: Date, to: Date) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    hour: sql<string>`DATE_FORMAT(occurred_at, '%Y-%m-%d %H:00:00')`,
    total: sql<number>`COUNT(*)`,
    autorizado: sql<number>`SUM(CASE WHEN decision = 'autorizado' THEN 1 ELSE 0 END)`,
    negado: sql<number>`SUM(CASE WHEN decision = 'negado' THEN 1 ELSE 0 END)`,
  }).from(accessLogs).where(and(gte(accessLogs.occurredAt, from), lte(accessLogs.occurredAt, to))).groupBy(sql`DATE_FORMAT(occurred_at, '%Y-%m-%d %H:00:00')`).orderBy(sql`DATE_FORMAT(occurred_at, '%Y-%m-%d %H:00:00')`);
}

// ─── Audit Logs ───────────────────────────────────────────────────────────────
export async function createAuditLog(data: {
  performedByUserId?: number | null;
  performedByName?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: number | null;
  details?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  severity?: "info" | "warning" | "critical";
}) {
  const db = await getDb();
  if (!db) return;

  // Gerar hash de integridade SHA-256 para detectar adulteração de logs
  const { createHash } = await import("crypto");
  const now = new Date();
  const payload = [
    data.action,
    data.entityType ?? "",
    String(data.entityId ?? ""),
    data.details ?? "",
    now.toISOString(),
  ].join("|");
  const integrityHash = createHash("sha256").update(payload).digest("hex");

  await db.insert(auditLogs).values({
    performedByUserId: data.performedByUserId ?? null,
    performedByName: data.performedByName ?? null,
    action: data.action,
    entityType: data.entityType ?? null,
    entityId: data.entityId ?? null,
    details: data.details ?? null,
    ipAddress: data.ipAddress ?? null,
    userAgent: data.userAgent ?? null,
    severity: data.severity ?? "info",
    integrityHash,
    occurredAt: now,
  });
}

export async function listAuditLogs(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(auditLogs).orderBy(desc(auditLogs.occurredAt)).limit(limit);
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export async function getDashboardMetrics() {
  const db = await getDb();
  if (!db) return null;
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [totalUsersRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(appUsers).where(eq(appUsers.status, "ativo"));
  const [totalDevicesRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(devices);
  const [offlineDevicesRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(devices).where(eq(devices.status, "offline"));
  const counts = await countAccessLogs({ from: dayAgo, to: now });
  const [avgDistRes] = await db.select({ avg: sql<number>`AVG(distance)` }).from(accessLogs).where(and(gte(accessLogs.occurredAt, dayAgo), lte(accessLogs.occurredAt, now)));
  const [onlineDevicesRes] = await db.select({ count: sql<number>`COUNT(*)` }).from(devices).where(eq(devices.status, "online"));
  return {
    totalUsers: Number(totalUsersRes?.count ?? 0),
    totalDevices: Number(totalDevicesRes?.count ?? 0),
    offlineDevices: Number(offlineDevicesRes?.count ?? 0),
    devicesOnline: Number(onlineDevicesRes?.count ?? 0),
    devicesOffline: Number(offlineDevicesRes?.count ?? 0),
    activeUsers: Number(totalUsersRes?.count ?? 0),
    totalAccesses: counts.total,
    totalAuthorized: counts.autorizado,
    totalDenied: counts.negado,
    totalErrors: counts.erro,
    avgDecisionTimeMs: null as number | null,
    last24h: counts,
    avgDistance: avgDistRes?.avg ?? null,
  };
}

// ─── Sync Snapshot ────────────────────────────────────────────────────────────
export async function listAllEmbeddingsForRegeneration() {
  const db = await getDb();
  if (!db) return [];
  // Join com faces para obter imageKey necessário para reger o embedding
  const result = await db
    .select({
      embeddingId: faceEmbeddings.id,
      faceId: faceEmbeddings.faceId,
      appUserId: faceEmbeddings.appUserId,
      modelName: faceEmbeddings.modelName,
      imageKey: faces.imageKey,
    })
    .from(faceEmbeddings)
    .innerJoin(faces, eq(faces.id, faceEmbeddings.faceId))
    .where(eq(faceEmbeddings.status, "ativo"));
  return result;
}

export async function getSyncSnapshot() {
  const db = await getDb();
  if (!db) return { users: [], devices: [], permissions: [], face_embeddings: [] };
  const [activeUsers, allDevices, activePermissions, activeEmbeddings] = await Promise.all([
    db.select().from(appUsers).where(eq(appUsers.status, "ativo")),
    db.select().from(devices),
    db.select().from(permissions).where(eq(permissions.status, "ativo")),
    db.select().from(faceEmbeddings).where(eq(faceEmbeddings.status, "ativo")),
  ]);
  return { users: activeUsers, devices: allDevices, permissions: activePermissions, face_embeddings: activeEmbeddings };
}
