import { authenticatedRequest } from './auth';

export interface Document {
  id: string;
  filename: string;
  title: string;
  department?: string;
  level?: string;
  createdAt?: number;
  relevantContent?: string[];
}

export interface ChatResponse {
  id: string;
  query: string;
  response: string;
  sources: Array<{
    documentId: string;
    relevantText: string;
  }>;
}

export interface SkillGapAnalysis {
  id: string;
  targetRole: string;
  currentSkills: string[];
  requiredSkills: string[];
  missingSkills: string[];
  roadmap: Array<{
    step: string;
    skills: string[];
    timeline: string;
  }>;
}

export interface Mentor {
  id: string;
  name: string;
  currentRole: string;
  previousRoles: string[];
  expertise: string[];
  department?: string;
}

export interface Analytics {
  totalUsers: number;
  usersByRole: Record<string, number>;
  totalDocuments: number;
  documentsByDepartment: Record<string, number>;
  totalQueries: number;
  queriesThisWeek: number;
  topQueried: string[];
}

export class ApiService {
  async uploadDocument(file: File, title: string, department?: string, level?: string): Promise<Document> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (department) formData.append('department', department);
    if (level) formData.append('level', level);

    const response = await fetch('/api/documents/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to upload document');
    }

    return response.json();
  }

  async getDocuments(filters?: { department?: string; level?: string }): Promise<Document[]> {
    const params = new URLSearchParams();
    if (filters?.department) params.set('department', filters.department);
    if (filters?.level) params.set('level', filters.level);

    const response = await authenticatedRequest('GET', `/api/documents?${params}`);
    return response.json();
  }

  async searchDocuments(query: string): Promise<Document[]> {
    const response = await authenticatedRequest('GET', `/api/documents/search?q=${encodeURIComponent(query)}`);
    return response.json();
  }

  async chatQuery(query: string, conversationHistory?: Array<{role: string, content: string}>): Promise<ChatResponse> {
    const response = await fetch('/api/chat/query', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, conversationHistory }),
    });

    if (!response.ok) {
      throw new Error('Failed to send chat query');
    }

    return response.json();
  }

  async analyzeSkillGap(targetRole: string, requiredSkills: string[]): Promise<SkillGapAnalysis> {
    const response = await authenticatedRequest('POST', '/api/personapath/skill-gap', {
      targetRole,
      requiredSkills,
    });
    return response.json();
  }

  async getMentors(filters?: { department?: string; expertise?: string }): Promise<Mentor[]> {
    const params = new URLSearchParams();
    if (filters?.department) params.set('department', filters.department);
    if (filters?.expertise) params.set('expertise', filters.expertise);

    const response = await authenticatedRequest('GET', `/api/personapath/mentors?${params}`);
    return response.json();
  }

  async getAnalytics(): Promise<Analytics> {
    const response = await authenticatedRequest('GET', '/api/analytics/overview');
    return response.json();
  }

  async updateProfile(skills: string[], goals: string[]): Promise<any> {
    const response = await authenticatedRequest('PUT', '/api/profile', { skills, goals });
    return response.json();
  }

  async getUsers(): Promise<any[]> {
    const response = await authenticatedRequest('GET', '/api/users');
    return response.json();
  }

  async createUser(userData: {
    email: string;
    password: string;
    role: string;
    name: string;
    department?: string;
    currentRole?: string;
  }): Promise<any> {
    const response = await authenticatedRequest('POST', '/api/users', userData);
    return response.json();
  }

  async deleteUser(id: string): Promise<void> {
    await authenticatedRequest('DELETE', `/api/users/${id}`);
  }

  async updateDocument(id: string, updates: { title: string; department?: string; level?: string }): Promise<Document> {
    const response = await authenticatedRequest('PUT', `/api/documents/${id}`, updates);
    return response.json();
  }

  async deleteDocument(id: string): Promise<void> {
    await authenticatedRequest('DELETE', `/api/documents/${id}`);
  }

  private getHeaders(): Headers {
    const headers = new Headers();
    const token = localStorage.getItem('auth_token');
    if (token) {
      headers.append('Authorization', `Bearer ${token}`);
    }
    headers.append('Content-Type', 'application/json');
    return headers;
  }
}

export const apiService = new ApiService();