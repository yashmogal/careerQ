import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(), // 'employee', 'hr', 'admin'
  name: text("name").notNull(),
  department: text("department"),
  currentRole: text("current_role"),
  skills: text("skills"), // JSON string
  goals: text("goals"), // JSON string
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  filename: text("filename").notNull(),
  title: text("title").notNull(),
  department: text("department"),
  level: text("level"),
  content: text("content").notNull(),
  metadata: text("metadata"), // JSON string
  uploadedBy: text("uploaded_by").references(() => users.id),
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

export const embeddings = sqliteTable("embeddings", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  documentId: text("document_id").references(() => documents.id),
  chunkText: text("chunk_text").notNull(),
  embedding: text("embedding").notNull(), // JSON string of vector
  chunkIndex: integer("chunk_index").notNull(),
});

export const queries = sqliteTable("queries", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  userId: text("user_id").references(() => users.id),
  query: text("query").notNull(),
  response: text("response"),
  documentsReferenced: text("documents_referenced"), // JSON string
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

export const skillGaps = sqliteTable("skill_gaps", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  userId: text("user_id").references(() => users.id),
  targetRole: text("target_role").notNull(),
  currentSkills: text("current_skills").notNull(), // JSON string
  requiredSkills: text("required_skills").notNull(), // JSON string
  missingSkills: text("missing_skills").notNull(), // JSON string
  roadmap: text("roadmap"), // JSON string
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

export const mentors = sqliteTable("mentors", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  userId: text("user_id").references(() => users.id),
  name: text("name").notNull(),
  currentRole: text("current_role").notNull(),
  previousRoles: text("previous_roles"), // JSON string
  expertise: text("expertise"), // JSON string
  department: text("department"),
  available: integer("available", { mode: 'boolean' }).default(true),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
});

export const insertQuerySchema = createInsertSchema(queries).omit({
  id: true,
  createdAt: true,
});

export const insertSkillGapSchema = createInsertSchema(skillGaps).omit({
  id: true,
  createdAt: true,
});

export const insertMentorSchema = createInsertSchema(mentors).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Query = typeof queries.$inferSelect;
export type InsertQuery = z.infer<typeof insertQuerySchema>;
export type SkillGap = typeof skillGaps.$inferSelect;
export type InsertSkillGap = z.infer<typeof insertSkillGapSchema>;
export type Mentor = typeof mentors.$inferSelect;
export type InsertMentor = z.infer<typeof insertMentorSchema>;

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type LoginData = z.infer<typeof loginSchema>;
