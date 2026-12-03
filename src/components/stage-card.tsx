// One stage on the item screen: approved value and the state of its latest submission.
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { STATUS_BADGE, submittedValue } from '@/components/submission-card';
import { Badge } from '@/components/ui/basics';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { compactPercent, periodLabel } from '@/lib/format';
import type { Stage } from '@/lib/types';

export function StageCard({ stage, onPress }: { stage: Stage; onPress: () => void }) {
  const { value, previous, submission } = stage;
  const badge = submission && STATUS_BADGE[submission.status];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.body}>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText weight="bold">{stage.name}</AppText>
            <AppText size={12} color={Colors.textMuted}>
              Bobot {compactPercent(stage.weight)}
            </AppText>
          </View>
          <AppText size={16} weight="bold" color={value === null ? Colors.textMuted : Colors.text}>
            {value === null ? 'Belum diukur' : compactPercent(value)}
          </AppText>
        </View>

        {previous && (
          <AppText size={12} color={Colors.textMuted}>
            Sebelumnya {compactPercent(previous.value)} · {periodLabel(previous.period_label)}
          </AppText>
        )}

        {submission && badge && (
          <View style={styles.submission}>
            <Badge label={badge.label} tone={badge.tone} />
            <AppText size={12} color={Colors.textMuted} style={styles.flex}>
              Diajukan {submittedValue(submission)} oleh {submission.submitted_by.name}
            </AppText>
          </View>
        )}
        {submission?.status === 'rejected' && submission.review_note && (
          <AppText size={12} color={Colors.dangerText}>
            {submission.review_note}
          </AppText>
        )}
      </View>
      <ChevronRight size={18} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pressed: { backgroundColor: Colors.subtle },
  flex: { flex: 1 },
  body: { flex: 1, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  submission: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
