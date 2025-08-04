import { apiRequest } from './queryClient';

export interface User {
  id: string;
  email: string;
  role: 'employee' | 'hr' | 'admin';
  name: string;
  department?: string;
  currentRole?: string;
  skills?: string[];
  goals?: string[];
}

export interface AuthResponse {
  token: string;
  user: User;
}

class AuthService {
  private token: string | null = null;
  private user: User | null = null;

  constructor() {
    // Check for existing auth on initialization
    this.token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        this.user = JSON.parse(userData);
      } catch {
        localStorage.removeItem('user_data');
      }
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest('POST', '/api/auth/login', { email, password });
    const authData: AuthResponse = await response.json();
    
    this.token = authData.token;
    this.user = authData.user;
    
    localStorage.setItem('auth_token', authData.token);
    localStorage.setItem('user_data', JSON.stringify(authData.user));
    
    return authData;
  }

  logout(): void {
    this.token = null;
    this.user = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return this.token !== null && this.user !== null;
  }

  hasRole(role: string): boolean {
    return this.user?.role === role;
  }

  async refreshUser(): Promise<User> {
    if (!this.token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch('/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${this.token}`,
      },
    });

    if (!response.ok) {
      this.logout();
      throw new Error('Authentication failed');
    }

    const user = await response.json();
    this.user = user;
    localStorage.setItem('user_data', JSON.stringify(user));
    
    return user;
  }
}

export const authService = new AuthService();

// Custom hook for API requests with auth
export async function authenticatedRequest(
  method: string,
  url: string,
  data?: unknown
): Promise<Response> {
  const token = authService.getToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: data ? JSON.stringify(data) : undefined,
    credentials: 'include',
  });

  if (response.status === 401) {
    authService.logout();
    window.location.href = '/login';
  }

  return response;
}
