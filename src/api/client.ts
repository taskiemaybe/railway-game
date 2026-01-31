/**
 * API Client for Railway Game
 * 
 * Handles communication with the backend server for both
 * demo mode and real Railway API integration.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export interface Project {
  id: string
  name: string
  description?: string
  serviceCount?: number
}

export interface Service {
  id: string
  name: string
  status: 'running' | 'building' | 'crashed' | 'sleeping'
  type?: 'web' | 'database' | 'worker' | 'cron'
}

export interface ProjectDetails extends Project {
  services: Service[]
}

export interface User {
  sub: string
  name: string
  email: string
  picture?: string
}

class ApiClient {
  private sessionId: string | null = null
  private isDemo = false

  setSession(sessionId: string) {
    this.sessionId = sessionId
  }

  setDemoMode(demo: boolean) {
    this.isDemo = demo
  }

  private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string>),
    }

    if (this.sessionId) {
      headers['X-Session-ID'] = this.sessionId
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }

    return response.json()
  }

  // Demo mode fallback data
  private getDemoProjects(): Project[] {
    return [
      { id: 'demo-1', name: 'my-startup', description: 'Main product', serviceCount: 5 },
      { id: 'demo-2', name: 'side-project', description: 'Experiments', serviceCount: 2 },
      { id: 'demo-3', name: 'blog', description: 'Personal site', serviceCount: 1 },
    ]
  }

  private getDemoProjectDetails(id: string): ProjectDetails | null {
    const projects: Record<string, ProjectDetails> = {
      'demo-1': {
        id: 'demo-1',
        name: 'my-startup',
        services: [
          { id: 's1', name: 'api', status: 'running', type: 'web' },
          { id: 's2', name: 'web', status: 'running', type: 'web' },
          { id: 's3', name: 'postgres', status: 'running', type: 'database' },
          { id: 's4', name: 'redis', status: 'sleeping', type: 'database' },
          { id: 's5', name: 'worker', status: 'building', type: 'worker' },
        ]
      },
      'demo-2': {
        id: 'demo-2',
        name: 'side-project',
        services: [
          { id: 's6', name: 'app', status: 'running', type: 'web' },
          { id: 's7', name: 'db', status: 'running', type: 'database' },
        ]
      },
      'demo-3': {
        id: 'demo-3',
        name: 'blog',
        services: [
          { id: 's8', name: 'ghost', status: 'crashed', type: 'web' },
        ]
      }
    }
    return projects[id] || null
  }

  async getProjects(): Promise<Project[]> {
    if (this.isDemo) {
      return this.getDemoProjects()
    }
    
    try {
      const response = await this.fetch<{ projects: Project[] }>(
        this.sessionId ? '/api/projects' : '/api/demo/projects'
      )
      return response.projects
    } catch (err) {
      console.warn('Failed to fetch projects, using demo data:', err)
      return this.getDemoProjects()
    }
  }

  async getProject(id: string): Promise<ProjectDetails | null> {
    if (this.isDemo) {
      return this.getDemoProjectDetails(id)
    }
    
    try {
      const response = await this.fetch<{ project: ProjectDetails }>(
        this.sessionId ? `/api/projects/${id}` : `/api/demo/projects/${id}`
      )
      return response.project
    } catch (err) {
      console.warn('Failed to fetch project, using demo data:', err)
      return this.getDemoProjectDetails(id)
    }
  }

  async getMe(): Promise<User | null> {
    if (this.isDemo || !this.sessionId) {
      return null
    }
    
    try {
      const response = await this.fetch<{ user: User }>('/api/me')
      return response.user
    } catch (err) {
      console.warn('Failed to fetch user:', err)
      return null
    }
  }

  // GraphQL proxy for real Railway API
  async graphql<T>(query: string, variables?: Record<string, any>): Promise<T> {
    if (!this.sessionId) {
      throw new Error('Not authenticated')
    }
    
    return this.fetch<T>('/api/graphql', {
      method: 'POST',
      body: JSON.stringify({ query, variables }),
    })
  }

  getLoginUrl(): string {
    return `${API_BASE}/auth/railway`
  }
}

export const api = new ApiClient()
export default api
