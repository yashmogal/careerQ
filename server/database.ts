import { drizzle } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from '@shared/schema';
import { sql } from 'drizzle-orm';

const sqlite = new Database('careerq.db');
export const db = drizzle(sqlite, { schema });

// Initialize database with tables and dummy data
export async function initializeDatabase() {
  // Create tables
  db.run(sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      department TEXT,
      current_role TEXT,
      skills TEXT,
      goals TEXT,
      created_at INTEGER DEFAULT (unixepoch())
    )
  `);

  db.run(sql`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      filename TEXT NOT NULL,
      title TEXT NOT NULL,
      department TEXT,
      level TEXT,
      content TEXT NOT NULL,
      metadata TEXT,
      uploaded_by TEXT REFERENCES users(id),
      created_at INTEGER DEFAULT (unixepoch())
    )
  `);

  db.run(sql`
    CREATE TABLE IF NOT EXISTS embeddings (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      document_id TEXT REFERENCES documents(id),
      chunk_text TEXT NOT NULL,
      embedding TEXT NOT NULL,
      chunk_index INTEGER NOT NULL
    )
  `);

  db.run(sql`
    CREATE TABLE IF NOT EXISTS queries (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT REFERENCES users(id),
      query TEXT NOT NULL,
      response TEXT,
      documents_referenced TEXT,
      created_at INTEGER DEFAULT (unixepoch())
    )
  `);

  db.run(sql`
    CREATE TABLE IF NOT EXISTS skill_gaps (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT REFERENCES users(id),
      target_role TEXT NOT NULL,
      current_skills TEXT NOT NULL,
      required_skills TEXT NOT NULL,
      missing_skills TEXT NOT NULL,
      roadmap TEXT,
      created_at INTEGER DEFAULT (unixepoch())
    )
  `);

  db.run(sql`
    CREATE TABLE IF NOT EXISTS mentors (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT REFERENCES users(id),
      name TEXT NOT NULL,
      current_role TEXT NOT NULL,
      previous_roles TEXT,
      expertise TEXT,
      department TEXT,
      available INTEGER DEFAULT 1
    )
  `);

  // Insert dummy users if they don't exist
  const existingUsers = db.select().from(schema.users).all();
  if (existingUsers.length === 0) {
    db.insert(schema.users).values([
      {
        email: 'admin@careerq.com',
        password: 'admin123', // In production, this should be hashed
        role: 'admin',
        name: 'Admin User',
        department: 'IT',
        currentRole: 'System Administrator'
      },
      {
        email: 'hr@careerq.com',
        password: 'hr123',
        role: 'hr',
        name: 'HR Manager',
        department: 'Human Resources',
        currentRole: 'HR Manager'
      },
      {
        email: 'employee@careerq.com',
        password: 'emp123',
        role: 'employee',
        name: 'John Employee',
        department: 'Engineering',
        currentRole: 'Software Developer',
        skills: JSON.stringify(['JavaScript', 'React', 'Node.js']),
        goals: JSON.stringify(['Become a Senior Developer', 'Learn AI/ML'])
      }
    ]).run();

    // Insert sample mentors
    const hrUser = db.select().from(schema.users).where(sql`email = 'hr@careerq.com'`).get();
    db.insert(schema.mentors).values([
      {
        userId: hrUser?.id,
        name: 'Sarah Johnson',
        currentRole: 'Senior Product Manager',
        previousRoles: JSON.stringify(['Product Owner', 'Business Analyst']),
        expertise: JSON.stringify(['Product Strategy', 'Stakeholder Management', 'Agile']),
        department: 'Product',
        available: true
      },
      {
        userId: hrUser?.id,
        name: 'Mike Chen',
        currentRole: 'Engineering Director',
        previousRoles: JSON.stringify(['Senior Engineer', 'Tech Lead', 'Engineering Manager']),
        expertise: JSON.stringify(['System Architecture', 'Team Leadership', 'Technical Strategy']),
        department: 'Engineering',
        available: true
      }
    ]).run();
  }
}
