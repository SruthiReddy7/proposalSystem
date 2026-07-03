import { create } from 'zustand';
import api from '@/lib/api';

export interface Project {
  _id: string;
  name: string;
  clientName: string;
  documentType: string;
  industry: string;
  status: string;
  proposalScore?: number;
  agentRuns: AgentRun[];
  createdAt: string;
  updatedAt: string;
  completionPct?: number;
}

export interface AgentRun {
  agentName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  tokensUsed?: number;
}

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;
  total: number;

  fetchProjects: (params?: Record<string, string>) => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (data: Partial<Project>) => Promise<Project>;
  updateProject: (id: string, data: Partial<Project>) => Promise<void>;
  setCurrentProject: (project: Project | null) => void;
  refreshPipelineStatus: (projectId: string) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,
  total: 0,

  fetchProjects: async (params = {}) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/projects', { params });
      set({ projects: data.data, total: data.total, isLoading: false });
    } catch {
      set({ error: 'Failed to load projects', isLoading: false });
    }
  },

  fetchProject: async (id) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/projects/${id}`);
      set({ currentProject: data.data, isLoading: false });
    } catch {
      set({ error: 'Failed to load project', isLoading: false });
    }
  },

  createProject: async (projectData) => {
    const { data } = await api.post('/projects', projectData);
    set((state) => ({ projects: [data.data, ...state.projects] }));
    return data.data;
  },

  updateProject: async (id, projectData) => {
    const { data } = await api.put(`/projects/${id}`, projectData);
    set((state) => ({
      projects: state.projects.map((p) => (p._id === id ? data.data : p)),
      currentProject: state.currentProject?._id === id ? data.data : state.currentProject,
    }));
  },

  setCurrentProject: (project) => set({ currentProject: project }),

  refreshPipelineStatus: async (projectId) => {
    try {
      const { data } = await api.get(`/agents/${projectId}/status`);
      const current = get().currentProject;
      if (current?._id === projectId) {
        set({
          currentProject: {
            ...current,
            status: data.data.status,
            agentRuns: data.data.agentRuns,
            proposalScore: data.data.proposalScore,
          },
        });
      }
    } catch {
      // silently fail — polling
    }
  },
}));
