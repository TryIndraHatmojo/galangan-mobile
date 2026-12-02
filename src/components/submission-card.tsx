// One submission: who sent it and when, the values, notes, files, and the review outcome.
import { StyleSheet, View } from 'react-native';

import { AttachmentList } from '@/components/attachment-list';
import { Badge, Card } from '@/components/ui/basics';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { EMPTY, exactPercent, formatDateTime } from '@/lib/format';
import type { Submission, SubmissionStatus } from '@/lib/types';

export const STATUS_BADGE: Record<SubmissionStatus, { label: string; tone: 'amber' | 'success' | 'danger' }> = {
  pending: { label: 'Menunggu', tone: 'amber' },
  approved: { label: 'Disetujui', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
};

type Props = {
  submission: Submission;
  /** Stage id to name; stages missing here are skipped. */
  stageNames: Record<string, string>;
};

export function SubmissionValues({ submission, stageNames }: Props) {
  const rows = Object.entries(submission.values).filter(([id]) => id in stageNames);
  if (rows.length === 0) return null;

  return (
    <View style={styles.values}>
      {rows.map(([id, value]) => (
        <View key={id} style={styles.valueRow}>
          <AppText style={styles.valueName} numberOfLines={2}>
            {stageNames[id]}
          </AppText>
          <AppText weight="bold" color={value === null ? Colors.textMuted : Colors.text}>
            {value === null ? 'Dikosongkan' : exactPercent(value)}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export function SubmissionCard({ submission, stageNames }: Props) {
  const badge = STATUS_BADGE[submission.status];

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <AppText weight="bold">{submission.submitted_by.name}</AppText>
          <AppText size={12} color={Colors.textMuted}>
            Diinput {formatDateTime(submission.submitted_at)}
          </AppText>
        </View>
        <Badge label={badge.label} tone={badge.tone} />
      </View>

      <SubmissionValues submission={submission} stageNames={stageNames} />

      {submission.notes && (
        <View style={styles.block}>
          <AppText size={12} color={Colors.textMuted}>
            Catatan
          </AppText>
          <AppText>{submission.notes}</AppText>
        </View>
      )}

      <AttachmentList attachments={submission.attachments} />

      {submission.status !== 'pending' && (
        <View style={styles.block}>
          <AppText size={12} color={Colors.textMuted}>
            {submission.status === 'approved' ? 'Disetujui' : 'Ditolak'} oleh {submission.reviewed_by ?? EMPTY}
            {submission.reviewed_at ? ` · ${formatDateTime(submission.reviewed_at)}` : ''}
          </AppText>
          {submission.review_note && <AppText color={Colors.dangerText}>{submission.review_note}</AppText>}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headText: { flex: 1, gap: 2 },
  values: { gap: 6 },
  valueRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  valueName: { flex: 1 },
  block: { gap: 2 },
});
