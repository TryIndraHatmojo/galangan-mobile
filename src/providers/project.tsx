import { useQuery } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import type { Project } from '@/lib/types';
import { useAuth } from '@/providers/auth';

const PROJECT_KEY = 'galangan.project';

type ProjectContextValue = {
  projects: Project[];
  /** The project every screen works on; `null` while loading or when the user has none. */
  project: Project | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
  select: (id: number) => void;
};

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const { user, can } = useAuth();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ['projects'],
    queryFn: api.projects,
    enabled: !!user && (can('realisasi.manage') || can('ringkasan.view')),
  });

  useEffect(() => {
    storage
      .get(PROJECT_KEY)
      .then((value) => value && setSelectedId(Number(value)))
      .catch(() => {});
  }, []);

  const projects = query.data ?? [];
  const project = projects.find((p) => p.id === selectedId) ?? projects[0] ?? null;

  const select = (id: number) => {
    setSelectedId(id);
    storage.set(PROJECT_KEY, String(id)).catch(() => {});
  };

  return (
    <ProjectContext
      value={{
        projects,
        project,
        isLoading: query.isLoading,
        error: query.data ? null : query.error,
        refetch: query.refetch,
        select,
      }}>
      {children}
    </ProjectContext>
  );
}

export function useProject() {
  const value = use(ProjectContext);
  if (!value) throw new Error('useProject must be used inside ProjectProvider');
  return value;
}
