import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { initializeDatabase } from "./database";
import { authenticateToken, requireRole, generateToken, type AuthenticatedRequest } from "./services/auth";
import { langchainService } from "./services/langchain";
import { vectorStore } from "./services/vector_store";
import { loginSchema, insertUserSchema, insertDocumentSchema } from "@shared/schema";
import multer from "multer";
import { promises as fs } from "fs";
import path from "path";

const upload = multer({ dest: 'uploads/' });

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize database
  await initializeDatabase();

  // Auth routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = generateToken(user.id);
      
      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          name: user.name,
          department: user.department,
          currentRole: user.currentRole
        }
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      department: user.department,
      currentRole: user.currentRole,
      skills: user.skills ? JSON.parse(user.skills) : [],
      goals: user.goals ? JSON.parse(user.goals) : []
    });
  });

  // User management routes (Admin only)
  app.get("/api/users", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        department: user.department,
        currentRole: user.currentRole,
        createdAt: user.createdAt
      })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      
      res.status(201).json({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        department: user.department,
        currentRole: user.currentRole
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.delete("/api/users/:id", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteUser(id);
      
      if (success) {
        res.json({ message: "User deleted successfully" });
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Document routes
  app.post("/api/documents/upload", authenticateToken, requireRole(['hr']), upload.single('file'), async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.file || !req.user) {
        return res.status(400).json({ message: "File and authentication required" });
      }

      const { title, department, level } = req.body;
      
      // Read file content
      const filePath = path.join(process.cwd(), req.file.path);
      const content = await fs.readFile(filePath, 'utf-8');
      
      // Create document record
      const document = await storage.createDocument({
        filename: req.file.originalname,
        title: title || req.file.originalname,
        department,
        level,
        content,
        metadata: JSON.stringify({
          size: req.file.size,
          mimetype: req.file.mimetype
        }),
        uploadedBy: req.user.id
      });

      // Add to vector store
      await vectorStore.addDocument(document.id, content);
      
      // Clean up uploaded file
      await fs.unlink(filePath);
      
      res.status(201).json(document);
    } catch (error) {
      console.error('Document upload error:', error);
      res.status(500).json({ message: "Failed to upload document" });
    }
  });

  app.get("/api/documents", authenticateToken, async (req, res) => {
    try {
      const { department, level } = req.query;
      const documents = await storage.getDocuments({
        department: department as string,
        level: level as string
      });
      
      res.json(documents.map(doc => ({
        id: doc.id,
        filename: doc.filename,
        title: doc.title,
        department: doc.department,
        level: doc.level,
        createdAt: doc.createdAt
      })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  app.get("/api/documents/search", authenticateToken, async (req, res) => {
    try {
      const { q } = req.query;
      if (!q || typeof q !== 'string') {
        return res.status(400).json({ message: "Query parameter required" });
      }

      const results = await vectorStore.searchSimilar(q, 10);
      const documentIds = Array.from(new Set(results.map(r => r.documentId)));
      
      const documents = await Promise.all(
        documentIds.map(id => storage.getDocument(id))
      );

      const response = documents
        .filter(doc => doc !== undefined)
        .map(doc => ({
          id: doc!.id,
          title: doc!.title,
          filename: doc!.filename,
          department: doc!.department,
          level: doc!.level,
          relevantContent: results
            .filter(r => r.documentId === doc!.id)
            .slice(0, 3)
            .map(r => {
              // Clean and format the text for display
              const cleanText = r.chunkText
                .replace(/\s+/g, ' ')
                .replace(/[^\w\s\.,!?-]/g, '') // Remove special characters
                .trim();
              return cleanText.length > 150 
                ? cleanText.substring(0, 147) + '...'
                : cleanText;
            })
            .filter(text => text.length > 20 && /[a-zA-Z]/.test(text)) // Only meaningful content with letters
        }))
        .filter(doc => doc.relevantContent.length > 0) // Only include docs with clean content
        .sort((a, b) => {
          // Sort by relevance - documents with query terms in title first
          const queryLower = q.toLowerCase();
          const aInTitle = a.title.toLowerCase().includes(queryLower) ? 1 : 0;
          const bInTitle = b.title.toLowerCase().includes(queryLower) ? 1 : 0;
          return bInTitle - aInTitle;
        });

      res.json(response);
    } catch (error) {
      console.error('Document search error:', error);
      res.status(500).json({ message: "Failed to search documents" });
    }
  });

  // Update document metadata
  app.put("/api/documents/:id", authenticateToken, requireRole(['hr']), async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const { title, department, level } = req.body;
      
      if (!title?.trim()) {
        return res.status(400).json({ message: "Title is required" });
      }

      const updates: any = { title: title.trim() };
      if (department) updates.department = department;
      if (level) updates.level = level;

      const updatedDocument = await storage.updateDocument(id, updates);
      if (!updatedDocument) {
        return res.status(404).json({ message: "Document not found" });
      }

      res.json(updatedDocument);
    } catch (error) {
      console.error('Document update error:', error);
      res.status(500).json({ message: "Failed to update document" });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", authenticateToken, requireRole(['hr']), async (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      
      const success = await storage.deleteDocument(id);
      if (!success) {
        return res.status(404).json({ message: "Document not found" });
      }

      res.json({ message: "Document deleted successfully" });
    } catch (error) {
      console.error('Document delete error:', error);
      res.status(500).json({ message: "Failed to delete document" });
    }
  });

  // Q&A Chat routes
  app.post("/api/chat/query", authenticateToken, async (req: AuthenticatedRequest, res) => {
    try {
      const { query, conversationHistory = [] } = req.body;
      if (!query || !req.user) {
        return res.status(400).json({ message: "Query required" });
      }

      // Search for relevant documents (if any exist)
      const similarChunks = await vectorStore.searchSimilar(query, 3);
      const context = similarChunks
        .map(chunk => chunk.chunkText)
        .filter(text => 
          text && 
          text.length > 10 && 
          !text.includes('�') && 
          !text.includes('%PDF') &&
          !/^[^a-zA-Z]*$/.test(text)
        );
      
      // Generate response using LLM with conversation history
      const response = await langchainService.generateResponse(query, context, conversationHistory);
      
      // Store query and response
      const queryRecord = await storage.createQuery({
        userId: req.user.id,
        query,
        response,
        documentsReferenced: JSON.stringify(similarChunks.map(c => c.documentId))
      });

      // Only return clean, readable sources
      const cleanSources = similarChunks
        .filter(chunk => 
          chunk.chunkText && 
          chunk.chunkText.length > 20 && 
          !chunk.chunkText.includes('�') && 
          !chunk.chunkText.includes('%PDF') &&
          /[a-zA-Z]/.test(chunk.chunkText)
        )
        .slice(0, 2) // Limit to 2 clean sources
        .map(chunk => ({
          documentId: chunk.documentId,
          relevantText: chunk.chunkText.substring(0, 150) + '...'
        }));

      res.json({
        id: queryRecord.id,
        query,
        response,
        sources: cleanSources
      });
    } catch (error) {
      console.error('Chat query error:', error);
      res.status(500).json({ message: "Failed to process query" });
    }
  });

  // PersonaPath routes
  app.post("/api/personapath/skill-gap", authenticateToken, async (req: AuthenticatedRequest, res) => {
    try {
      const { targetRole, requiredSkills } = req.body;
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const currentSkills = user.skills ? JSON.parse(user.skills) : [];
      
      const analysis = await langchainService.generateSkillGapAnalysis(
        currentSkills,
        targetRole,
        requiredSkills
      );

      // Store skill gap analysis
      const skillGap = await storage.createSkillGap({
        userId: req.user.id,
        targetRole,
        currentSkills: JSON.stringify(currentSkills),
        requiredSkills: JSON.stringify(requiredSkills),
        missingSkills: JSON.stringify(analysis.missingSkills),
        roadmap: JSON.stringify(analysis.roadmap)
      });

      res.json({
        id: skillGap.id,
        targetRole,
        currentSkills,
        requiredSkills,
        missingSkills: analysis.missingSkills,
        roadmap: analysis.roadmap
      });
    } catch (error) {
      console.error('Skill gap analysis error:', error);
      res.status(500).json({ message: "Failed to analyze skill gap" });
    }
  });

  app.get("/api/personapath/mentors", authenticateToken, async (req, res) => {
    try {
      const { department, expertise } = req.query;
      const mentors = await storage.getMentors({
        department: department as string,
        expertise: expertise as string
      });
      
      res.json(mentors.map(mentor => ({
        id: mentor.id,
        name: mentor.name,
        currentRole: mentor.currentRole,
        previousRoles: mentor.previousRoles ? JSON.parse(mentor.previousRoles) : [],
        expertise: mentor.expertise ? JSON.parse(mentor.expertise) : [],
        department: mentor.department
      })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch mentors" });
    }
  });

  // Analytics routes (Admin only)
  app.get("/api/analytics/overview", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const queries = await storage.getAllQueries();
      const documents = await storage.getDocuments();
      
      // Calculate basic stats
      const usersByRole = users.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const queriesThisWeek = queries.filter(q => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return q.createdAt && new Date(Number(q.createdAt) * 1000) >= weekAgo;
      }).length;

      const documentsByDepartment = documents.reduce((acc, doc) => {
        const dept = doc.department || 'Unknown';
        acc[dept] = (acc[dept] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      res.json({
        totalUsers: users.length,
        usersByRole,
        totalDocuments: documents.length,
        documentsByDepartment,
        totalQueries: queries.length,
        queriesThisWeek,
        topQueried: [] // TODO: Implement query frequency analysis
      });
    } catch (error) {
      console.error('Analytics error:', error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Profile routes
  app.put("/api/profile", authenticateToken, async (req: AuthenticatedRequest, res) => {
    try {
      const { skills, goals } = req.body;
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }

      const updatedUser = await storage.updateUser(req.user.id, {
        skills: skills ? JSON.stringify(skills) : undefined,
        goals: goals ? JSON.stringify(goals) : undefined
      });

      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({
        id: updatedUser.id,
        email: updatedUser.email,
        role: updatedUser.role,
        name: updatedUser.name,
        department: updatedUser.department,
        currentRole: updatedUser.currentRole,
        skills: updatedUser.skills ? JSON.parse(updatedUser.skills) : [],
        goals: updatedUser.goals ? JSON.parse(updatedUser.goals) : []
      });
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
