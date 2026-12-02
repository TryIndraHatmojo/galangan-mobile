// Mirrors the Laravel API resources (app/Http/Resources/Api/V1).

export type Permission =
  | 'ringkasan.view'
  | 'realisasi.manage'
  | 'realisasi.approve'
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

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export type Attachment = {
  id: number;
  kind: 'photo' | 'document';
  name: string;
  mime: string;
  size: number;
  /** Behind auth: requests must carry the Bearer token. */
  url: string;
};

export type Submission = {
  id: number;
  period_id: number;
  item_id: string;
  status: SubmissionStatus;
  /** Stage id to value; `null` removes the measurement once approved. */
  values: Record<string, number | null>;
  notes: string | null;
  submitted_by: { id: number; name: string };
  submitted_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  attachments: Attachment[];
};

export type PendingSubmission = Submission & {
  project_id: number;
  project_name: string;
  period_label: string;
  item_name: string;
  /** Stage id to stage name. */
  stages: Record<string, string>;
};

export type SubmissionResult = {
  period: Period;
  item: { id: string; name: string; progress: number | null };
  submission: Submission;
};

/** A file picked on the device that is not uploaded yet. */
export type LocalFile = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

/** One item's realization submitted for approval; `null` removes a stage value. */
export type SubmissionPayload = {
  item: string;
  values: Record<string, number | null>;
  notes?: string;
  photos: LocalFile[];
  documents: LocalFile[];
};
