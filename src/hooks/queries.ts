import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { MeasurementPayload } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { useProject } from '@/providers/project';

const keys = {
  periods: (project: number) => ['periods', project] as const,
  period: (project: number, period: number) => ['period', project, period] as const,
  summary: (project: number) => ['summary', project] as const,
};

export function usePeriods() {
  const { can } = useAuth();
  const projectId = useProject().project?.id ?? 0;

  return useQuery({
    queryKey: keys.periods(projectId),
    queryFn: () => api.periods(projectId),
    enabled: projectId > 0 && (can('realisasi.manage') || can('ringkasan.view')),
  });
}

export function usePeriodDetail(periodId: number | undefined) {
  const { can } = useAuth();
  const projectId = useProject().project?.id ?? 0;

  return useQuery({
    queryKey: keys.period(projectId, periodId ?? 0),
    queryFn: () => api.period(projectId, periodId as number),
    enabled: projectId > 0 && !!periodId && can('realisasi.manage'),
  });
}

export function useSummary() {
  const { can } = useAuth();
  const projectId = useProject().project?.id ?? 0;

  return useQuery({
    queryKey: keys.summary(projectId),
    queryFn: () => api.summary(projectId),
    enabled: projectId > 0 && can('ringkasan.view'),
  });
}

function useRefreshPeriod(periodId: number) {
  const queryClient = useQueryClient();
  const projectId = useProject().project?.id ?? 0;

  const refresh = () =>
    Promise.all(
      [keys.period(projectId, periodId), keys.periods(projectId), keys.summary(projectId)].map(
        (queryKey) => queryClient.invalidateQueries({ queryKey }),
      ),
    );

  return { projectId, refresh };
}

export function useSaveMeasurements(periodId: number) {
  const { projectId, refresh } = useRefreshPeriod(periodId);

  return useMutation({
    mutationFn: (payload: MeasurementPayload) => api.saveMeasurements(projectId, periodId, payload),
    // Also on failure: the period may have been closed from the web meanwhile.
    onSettled: refresh,
  });
}

export function useClosePeriod(periodId: number) {
  const { projectId, refresh } = useRefreshPeriod(periodId);

  return useMutation({
    mutationFn: () => api.closePeriod(projectId, periodId),
    onSettled: refresh,
  });
}
