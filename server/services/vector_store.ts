import { storage } from '../storage';
import { langchainService } from './langchain';
import * as schema from '@shared/schema';
import { db } from '../database';
import { eq } from 'drizzle-orm';

export class VectorStore {
  async addDocument(documentId: string, content: string): Promise<void> {
    try {
      const chunks = await langchainService.chunkText(content);
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const embedding = await langchainService.generateEmbedding(chunk);
        
        await db.insert(schema.embeddings).values({
          documentId,
          chunkText: chunk,
          embedding: JSON.stringify(embedding),
          chunkIndex: i
        });
      }
    } catch (error) {
      console.error('Failed to add document to vector store:', error);
      throw error;
    }
  }

  async searchSimilar(query: string, limit: number = 5): Promise<Array<{
    documentId: string;
    chunkText: string;
    similarity: number;
  }>> {
    try {
      const queryEmbedding = await langchainService.generateEmbedding(query);
      
      // Get all embeddings (in production, use proper vector search)
      const embeddings = await db.select().from(schema.embeddings).all();
      
      const results = embeddings
        .filter(embedding => {
          const text = embedding.chunkText;
          // Filter out corrupted, binary, or non-readable content
          return text && 
                 text.length > 20 && 
                 !text.includes('�') && 
                 !text.includes('%PDF') &&
                 !text.includes('endstream') &&
                 !text.includes('endobj') &&
                 !/^[^a-zA-Z]*$/.test(text) &&
                 /[a-zA-Z]/.test(text) &&
                 // Check for reasonable text-to-special-character ratio
                 (text.match(/[a-zA-Z0-9\s]/g) || []).length / text.length > 0.7;
        })
        .map(embedding => {
          const embeddingVector = JSON.parse(embedding.embedding);
          const similarity = this.cosineSimilarity(queryEmbedding, embeddingVector);
          
          return {
            documentId: embedding.documentId!,
            chunkText: embedding.chunkText,
            similarity
          };
        });

      // Sort by similarity and return top results
      return results
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);
    } catch (error) {
      console.error('Vector search failed:', error);
      return [];
    }
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;
    
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    
    if (normA === 0 || normB === 0) return 0;
    
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  async getDocumentChunks(documentId: string): Promise<string[]> {
    const embeddings = await db.select()
      .from(schema.embeddings)
      .where(eq(schema.embeddings.documentId, documentId))
      .orderBy(schema.embeddings.chunkIndex)
      .all();
    
    return embeddings.map(e => e.chunkText);
  }
}

export const vectorStore = new VectorStore();
