import { type User, type InsertUser, type Document, type InsertDocument, type Query, type InsertQuery, type SkillGap, type InsertSkillGap, type Mentor } from "@shared/schema";
import { db } from "./database";
import * as schema from "@shared/schema";
import { eq, like, and } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  deleteUser(id: string): Promise<boolean>;

  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocuments(filters?: { department?: string; level?: string }): Promise<Document[]>;
  getDocument(id: string): Promise<Document | undefined>;
  updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  searchDocuments(query: string): Promise<Document[]>;

  // Query operations
  createQuery(query: InsertQuery): Promise<Query>;
  getUserQueries(userId: string): Promise<Query[]>;
  getAllQueries(): Promise<Query[]>;

  // Skill gap operations
  createSkillGap(skillGap: InsertSkillGap): Promise<SkillGap>;
  getUserSkillGaps(userId: string): Promise<SkillGap[]>;

  // Mentor operations
  getMentors(filters?: { department?: string; expertise?: string }): Promise<Mentor[]>;
  createMentor(mentor: any): Promise<Mentor>;
}

export class SQLiteStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    return db.select().from(schema.users).where(eq(schema.users.id, id)).get();
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = db.insert(schema.users).values(insertUser).returning().get();
    return result;
  }

  async updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined> {
    const result = db.update(schema.users)
      .set(user)
      .where(eq(schema.users.id, id))
      .returning()
      .get();
    return result;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(schema.users).all();
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = db.delete(schema.users).where(eq(schema.users.id, id)).run();
    return result.changes > 0;
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const result = db.insert(schema.documents).values(document).returning().get();
    return result;
  }

  async getDocuments(filters?: { department?: string; level?: string }): Promise<Document[]> {
    const conditions = [];
    
    if (filters?.department) {
      conditions.push(eq(schema.documents.department, filters.department));
    }
    if (filters?.level) {
      conditions.push(eq(schema.documents.level, filters.level));
    }
    
    if (conditions.length > 0) {
      return db.select()
        .from(schema.documents)
        .where(and(...conditions))
        .all();
    }
    
    return db.select().from(schema.documents).all();
  }

  async getDocument(id: string): Promise<Document | undefined> {
    return db.select().from(schema.documents).where(eq(schema.documents.id, id)).get();
  }

  async updateDocument(id: string, updates: Partial<InsertDocument>): Promise<Document | undefined> {
    const result = db.update(schema.documents)
      .set(updates)
      .where(eq(schema.documents.id, id))
      .returning()
      .get();
    return result;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = db.delete(schema.documents)
      .where(eq(schema.documents.id, id))
      .run();
    return result.changes > 0;
  }

  async searchDocuments(query: string): Promise<Document[]> {
    return db.select()
      .from(schema.documents)
      .where(
        like(schema.documents.title, `%${query}%`)
      )
      .all();
  }

  async createQuery(query: InsertQuery): Promise<Query> {
    const result = db.insert(schema.queries).values(query).returning().get();
    return result;
  }

  async getUserQueries(userId: string): Promise<Query[]> {
    return db.select()
      .from(schema.queries)
      .where(eq(schema.queries.userId, userId))
      .all();
  }

  async getAllQueries(): Promise<Query[]> {
    return db.select().from(schema.queries).all();
  }

  async createSkillGap(skillGap: InsertSkillGap): Promise<SkillGap> {
    const result = db.insert(schema.skillGaps).values(skillGap).returning().get();
    return result;
  }

  async getUserSkillGaps(userId: string): Promise<SkillGap[]> {
    return db.select()
      .from(schema.skillGaps)
      .where(eq(schema.skillGaps.userId, userId))
      .all();
  }

  async getMentors(filters?: { department?: string; expertise?: string }): Promise<Mentor[]> {
    const conditions = [eq(schema.mentors.available, true)];
    
    if (filters?.department) {
      conditions.push(eq(schema.mentors.department, filters.department));
    }
    
    return db.select()
      .from(schema.mentors)
      .where(and(...conditions))
      .all();
  }

  async createMentor(mentor: any): Promise<Mentor> {
    const result = db.insert(schema.mentors).values(mentor).returning().get();
    return result;
  }
}

export const storage = new SQLiteStorage();
