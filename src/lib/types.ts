// Mirrors the Laravel API resources (app/Http/Resources/Api/V1).

export type Permission =
  | 'ringkasan.view'
  | 'realisasi.manage'
  | 'proyek.manage'
  | 'form-builder.manage'
  | 'wbs.manage'
  | 'rencana.manage'
  | 'pengguna.manage'
  | 'peran.manage';

export type User = {
  id: number;
  name: string;
  email: string;
  permissions: string[];
};

export type Project = {
  id: number;
  code: string;
  name: string;
  yard: string;
  start: string;
  end: string;
};

export type Period = {
  id: number;
  label: string;
  start: string;
  end: string;
  target: number | null;
  actual: number | null;
  deviation: number | null;
  measurement_count: number;
  partial: boolean;
  closed: boolean;
  closed_at: string | null;
};

/** Latest value filled in an earlier period. Information only, never copied into `value`. */
export type PreviousValue = {
  value: number;
  period_id: number;
  period_label: string;
};

export type Stage = {
  id: string;
  name: string;
  weight: number;
  value: number | null;
  previous: PreviousValue | null;
};

export type Item = {
  id: string;
  name: string;
  /** Cancelled in this period's revision: weight 0, saving it returns 422. */
  cancelled: boolean;
  weight: number;
  progress: number | null;
  contribution: number | null;
  previous_progress: number | null;
  stages: Stage[];
};

export type Group = {
  id: string;
  name: string;
  weight: number;
  progress: number | null;
  contribution: number | null;
  items: Item[];
};

export type PeriodDetail = Period & {
  measured_stages: number;
  expected_stages: number;
  groups: Group[];
};

export type Summary = {
  project: Project;
  current: Period | null;
  history: Period[];
};

export type LoginPayload = {
  email: string;
  password: string;
  device_name: string;
  code?: string;
  recovery_code?: string;
};

/** Stage values to store for one item; `null` removes the measurement. */
export type MeasurementPayload = {
  item: string;
  values: Record<string, number | null>;
};
