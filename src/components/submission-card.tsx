// One submission: who sent it and when, the value, notes, files, and the review outcome.
import { StyleSheet, View } from 'react-native';

import { AttachmentList } from '@/components/attachment-list';
import { Badge, Card } from '@/components/ui/basics';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { EMPTY, compactPercent, formatDateTime } from '@/lib/format';
import type { Submission, SubmissionStatus } from '@/lib/types';

export const STATUS_BADGE: Record<SubmissionStatus, { label: string; tone: 'amber' | 'success' | 'danger' }> = {
  pending: { label: 'Menunggu', tone: 'amber' },
  approved: { label: 'Disetujui', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
};

export const submittedValue = (submission: Submission) =>
  submission.value === null ? 'Dikosongkan' : compactPercent(submission.value);

export function SubmissionCard({ submission }: { submission: Submission }) {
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

      <AppText size={18} weight="bold" color={submission.value === null ? Colors.textMuted : Colors.text}>
        {submittedValue(submission)}
      </AppText>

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
  block: { gap: 2 },
});
