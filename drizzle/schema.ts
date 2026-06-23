import {
  boolean,
  float,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ─── Core auth users (Manus OAuth) ────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── App Users (pessoas cadastradas no sistema de acesso) ─────────────────────
export const appUsers = mysqlTable("app_users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  email: varchar("email", { length: 150 }),
  employeeCode: varchar("employee_code", { length: 50 }),
  department: varchar("department", { length: 100 }),
  jobRole: varchar("job_role", { length: 50 }),
  // Papéis: Admin, Operador, Auditor (conforme SDD)
  accessRole: mysqlEnum("access_role", ["Admin", "Operador", "Auditor"]).default("Operador").notNull(),
  status: mysqlEnum("status", ["ativo", "inativo"]).default("ativo").notNull(),
  consentAccepted: boolean("consent_accepted").default(false).notNull(),
  consentAcceptedAt: timestamp("consent_accepted_at"),
  // LGPD Art. 18 — direito de revogação do consentimento
  consentRevokedAt: timestamp("consent_revoked_at"),
  consentRevokedReason: varchar("consent_revoked_reason", { length: 255 }),
  // LGPD Art. 16 — prazo de retenção e base legal
  dataRetentionUntil: timestamp("data_retention_until"),
  legalBasis: varchar("legal_basis", { length: 100 }).default("consentimento"),
  // Rastreabilidade de IP no cadastro
  registeredFromIp: varchar("registered_from_ip", { length: 45 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type AppUser = typeof appUsers.$inferSelect;
export type InsertAppUser = typeof appUsers.$inferInsert;

// ─── Faces ────────────────────────────────────────────────────────────────────
export const faces = mysqlTable("faces", {
  id: int("id").autoincrement().primaryKey(),
  appUserId: int("app_user_id").notNull(),
  imageKey: varchar("image_key", { length: 500 }).notNull(),
  imageUrl: text("image_url").notNull(),
  status: mysqlEnum("status", ["ativo", "inativo"]).default("ativo").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Face = typeof faces.$inferSelect;
export type InsertFace = typeof faces.$inferInsert;

// ─── Face Embeddings ──────────────────────────────────────────────────────────
export const faceEmbeddings = mysqlTable("face_embeddings", {
  id: int("id").autoincrement().primaryKey(),
  faceId: int("face_id").notNull(),
  appUserId: int("app_user_id").notNull(),
  modelName: varchar("model_name", { length: 100 }).default("Facenet").notNull(),
  // Embedding armazenado como JSON serializado (array de floats)
  embeddingJson: text("embedding_json").notNull(),
  embeddingDimension: int("embedding_dimension").default(128).notNull(),
  status: mysqlEnum("status", ["ativo", "inativo"]).default("ativo").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type FaceEmbedding = typeof faceEmbeddings.$inferSelect;
export type InsertFaceEmbedding = typeof faceEmbeddings.$inferInsert;

// ─── Devices ──────────────────────────────────────────────────────────────────
export const devices = mysqlTable("devices", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  location: varchar("location", { length: 150 }),
  deviceType: mysqlEnum("device_type", ["camera", "catraca", "leitor", "outro"]).default("camera").notNull(),
  status: mysqlEnum("status", ["online", "offline", "manutencao"]).default("offline").notNull(),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Device = typeof devices.$inferSelect;
export type InsertDevice = typeof devices.$inferInsert;

// ─── Permissions ──────────────────────────────────────────────────────────────
export const permissions = mysqlTable("permissions", {
  id: int("id").autoincrement().primaryKey(),
  appUserId: int("app_user_id").notNull(),
  deviceId: int("device_id").notNull(),
  validFrom: timestamp("valid_from"),
  validUntil: timestamp("valid_until"),
  // Dias da semana permitidos: "1,2,3,4,5" = seg-sex
  allowedDays: varchar("allowed_days", { length: 20 }).default("1,2,3,4,5"),
  // Janela de horário: "08:00-18:00"
  timeWindowStart: varchar("time_window_start", { length: 5 }).default("00:00"),
  timeWindowEnd: varchar("time_window_end", { length: 5 }).default("23:59"),
  status: mysqlEnum("status", ["ativo", "inativo"]).default("ativo").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = typeof permissions.$inferInsert;

// ─── Access Logs ──────────────────────────────────────────────────────────────
export const accessLogs = mysqlTable("access_logs", {
  id: int("id").autoincrement().primaryKey(),
  appUserId: int("app_user_id"),
  deviceId: int("device_id"),
  decision: mysqlEnum("decision", ["autorizado", "negado", "erro"]).notNull(),
  distance: float("distance"),
  threshold: float("threshold"),
  reason: text("reason"),
  capturedImageKey: varchar("captured_image_key", { length: 500 }),
  capturedImageUrl: text("captured_image_url"),
  isOnline: boolean("is_online").default(true).notNull(),
  occurredAt: timestamp("occurred_at").defaultNow().notNull(),
});

export type AccessLog = typeof accessLogs.$inferSelect;
export type InsertAccessLog = typeof accessLogs.$inferInsert;

// ─── Audit Logs ───────────────────────────────────────────────────────────────
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  // ID do usuário do sistema (admin/operador) que executou a ação
  performedByUserId: int("performed_by_user_id"),
  performedByName: varchar("performed_by_name", { length: 150 }),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }),
  entityId: int("entity_id"),
  details: text("details"),
  // Rastreabilidade de segurança
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: varchar("user_agent", { length: 500 }),
  // Severidade do evento: info | warning | critical
  severity: mysqlEnum("severity", ["info", "warning", "critical"]).default("info").notNull(),
  // Hash de integridade SHA-256 do evento (action + entityType + entityId + details + occurredAt)
  integrityHash: varchar("integrity_hash", { length: 64 }),
  occurredAt: timestamp("occurred_at").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
