import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import type { SubmissionPayload } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { useProject } from '@/providers/project';

const keys = {
  periods: (project: number) => ['periods', project] as const,
  period: (project: number, period: number) => ['period', project, period] as const,
  summary: (project: number) => ['summary', project] as const,
  submissions: (project: number, period: number) => ['submissions', project, period] as const,
  pending: ['submissions', 'pending'] as const,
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

/** Submission history of a period, optionally narrowed to one item on the client. */
export function useSubmissions(periodId: number | undefined) {
  const { can } = useAuth();
  const projectId = useProject().project?.id ?? 0;

  return useQuery({
    queryKey: keys.submissions(projectId, periodId ?? 0),
    queryFn: () => api.submissions(projectId, periodId as number),
    enabled: projectId > 0 && !!periodId && can('realisasi.manage'),
  });
}

/** Queue across every project the user can access. */
export function usePendingSubmissions() {
  const { can } = useAuth();

  return useQuery({
    queryKey: keys.pending,
    queryFn: api.pendingSubmissions,
    enabled: can('realisasi.approve'),
  });
}

function useRefreshPeriod(periodId: number) {
  const queryClient = useQueryClient();
  const projectId = useProject().project?.id ?? 0;

  const refresh = () =>
    Promise.all(
      [
        keys.period(projectId, periodId),
        keys.periods(projectId),
        keys.summary(projectId),
        keys.submissions(projectId, periodId),
        keys.pending,
      ].map(
        (queryKey) => queryClient.invalidateQueries({ queryKey }),
      ),
    );

  return { projectId, refresh };
}

export function useSubmitRealization(periodId: number) {
  const { projectId, refresh } = useRefreshPeriod(periodId);

  return useMutation({
    mutationFn: (payload: SubmissionPayload) => api.submitRealization(projectId, periodId, payload),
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

/** Approving changes progress, so every report derived from measurements is refetched. */
function useReview<V>(decide: (vars: V) => Promise<unknown>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: decide,
    onSettled: () =>
      Promise.all(
        ['submissions', 'period', 'periods', 'summary'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });
}

export function useApproveSubmission() {
  return useReview(({ projectId, id }: { projectId: number; id: number }) => api.approveSubmission(projectId, id));
}

export function useRejectSubmission() {
  return useReview(({ projectId, id, note }: { projectId: number; id: number; note: string }) =>
    api.rejectSubmission(projectId, id, note),
  );
}
