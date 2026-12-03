// Local preview of the server's calculation (app/Support/ProgressReport.php).
import type { Item, Stage } from './types';

export function itemPreview(item: Item, stages: Stage[]) {
  const measured = stages.filter((stage) => stage.value !== null);
  const progress = measured.length
    ? measured.reduce((sum, stage) => sum + (stage.weight * (stage.value as number)) / 100, 0)
    : null;

  return {
    progress,
    contribution: progress === null ? null : (item.weight * progress) / 100,
    measured: measured.length,
  };
}

export const measuredCount = (item: Item) => item.stages.filter((s) => s.value !== null).length;

export const pendingCount = (item: Item) => item.stages.filter((s) => s.submission?.status === 'pending').length;

export const roundValue = (value: number) => Math.round(value * 10_000) / 10_000;

export const clampValue = (value: number) => roundValue(Math.min(100, Math.max(0, value)));
