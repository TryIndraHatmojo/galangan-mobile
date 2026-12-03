import type { LocalFile } from './types';

// Same limits as the server (RealizationSubmission::RULES), so mistakes show before an upload starts.
export const MAX_FILES = 10;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
export const MAX_NOTES = 2000;

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export type AttachmentKind = 'photo' | 'document';

const RULES = {
  photo: {
    types: PHOTO_TYPES,
    maxBytes: MAX_PHOTO_BYTES,
    typeMessage: 'Foto harus berupa gambar JPG, PNG, atau WEBP.',
    sizeMessage: 'Ukuran satu foto maksimal 10 MB.',
    countMessage: `Maksimal ${MAX_FILES} foto per pengajuan.`,
  },
  document: {
    types: DOCUMENT_TYPES,
    maxBytes: MAX_DOCUMENT_BYTES,
    typeMessage: 'Dokumen harus berupa PDF, Word, atau Excel.',
    sizeMessage: 'Ukuran satu dokumen maksimal 20 MB.',
    countMessage: `Maksimal ${MAX_FILES} dokumen per pengajuan.`,
  },
};

/** Keeps the files that pass the server's rules and reports the first problem found. */
export function acceptFiles(kind: AttachmentKind, current: LocalFile[], incoming: LocalFile[]) {
  const rule = RULES[kind];
  const accepted = [...current];
  let error: string | null = null;

  for (const file of incoming) {
    if (accepted.some((existing) => existing.uri === file.uri)) continue;
    if (!rule.types.includes(file.mimeType)) error ??= rule.typeMessage;
    else if (file.size !== undefined && file.size > rule.maxBytes) error ??= rule.sizeMessage;
    else if (accepted.length >= MAX_FILES) error ??= rule.countMessage;
    else accepted.push(file);
  }

  return { files: accepted, error };
}
