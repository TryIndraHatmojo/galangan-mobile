// Screen 6 "Tinjau & tutup periode".
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Lock, TrendingDown, TrendingUp } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, ProgressBar, QueryState, ScreenHeader, Stat } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { useClosePeriod, usePeriodDetail } from '@/hooks/queries';
import { confirm } from '@/lib/dialog';
import { dateRange, deviation, formatDate, formatNumber, percent, periodLabel, points } from '@/lib/format';
import type { Group, PeriodDetail } from '@/lib/types';
import { useAuth } from '@/providers/auth';

const TOP_GROUPS = 4;

function DeviationAlert({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <View style={[styles.alert, { backgroundColor: Colors.subtle }]}>
        <AppText color={Colors.textMuted}>Deviasi belum bisa dihitung: target atau realisasi kosong.</AppText>
      </View>
    );
  }

  const behind = value < 0;
  const Icon = behind ? TrendingDown : TrendingUp;
  const color = behind ? Colors.danger : Colors.successText;

  return (
    <View style={[styles.alert, { backgroundColor: behind ? Colors.dangerBg : Colors.successBg }]}>
      <Icon size={22} color={color} />
      <View style={styles.flex}>
        <AppText size={15} weight="bold" color={color}>
          Deviasi {deviation(value)}
        </AppText>
        <AppText size={13} color={behind ? Colors.dangerText : Colors.successText}>
          {behind
            ? 'Realisasi di bawah target. Terlambat dari rencana.'
            : 'Realisasi sesuai atau melampaui target.'}
        </AppText>
      </View>
    </View>
  );
}

function Contributions({ groups, total }: { groups: Group[]; total: number | null }) {
  const sorted = [...groups].sort((a, b) => (b.contribution ?? 0) - (a.contribution ?? 0));
  // Folding a single group into "1 kelompok lainnya" would save no space.
  const shown = sorted.length > TOP_GROUPS + 1 ? sorted.slice(0, TOP_GROUPS) : sorted;
  const rest = sorted.slice(shown.length);

  const rows = shown.map((group) => ({ key: group.id, name: group.name, value: group.contribution }));
  if (rest.length > 0) {
    rows.push({
      key: 'rest',
      name: `${rest.length} kelompok lainnya`,
      value: rest.reduce((sum, group) => sum + (group.contribution ?? 0), 0),
    });
  }

  return (
    <Card style={styles.card}>
      <AppText size={16} weight="bold">
        Kontribusi terhadap realisasi
      </AppText>
      {rows.map((row) => (
        <View key={row.key} style={styles.tableRow}>
          <AppText style={styles.flex}>{row.name}</AppText>
          <AppText weight="bold">{points(row.value)}</AppText>
        </View>
      ))}
      <View style={styles.tableRow}>
        <AppText weight="bold" style={styles.flex}>
          Total
        </AppText>
        <AppText weight="bold">{points(total)}</AppText>
      </View>
    </Card>
  );
}

function Totals({ period }: { period: PeriodDetail }) {
  const complete = period.measured_stages === period.expected_stages;

  return (
    <Card style={styles.card}>
      <View style={styles.stats}>
        <Stat label="Realisasi fisik" value={percent(period.actual)} size={28} color={Colors.primary} />
        <Stat label="Target rencana" value={percent(period.target)} size={28} />
      </View>
      <DeviationAlert value={period.deviation} />
      <View style={styles.between}>
        <AppText size={13} color={Colors.textMuted}>
          Tahap terukur
        </AppText>
        <AppText size={13} weight="bold">
          {formatNumber(period.measured_stages)} / {formatNumber(period.expected_stages)}
          {complete ? ' · lengkap' : ''}
        </AppText>
      </View>
      <ProgressBar
        value={period.expected_stages ? (period.measured_stages / period.expected_stages) * 100 : 0}
      />
    </Card>
  );
}

export default function ReviewScreen() {
  const { periodId: param } = useLocalSearchParams<{ periodId: string }>();
  const periodId = Number(param);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { can } = useAuth();
  const query = usePeriodDetail(periodId);
  const close = useClosePeriod(periodId);
  const period = query.data;

  if (!period) {
    return (
      <View style={styles.screen}>
        <ScreenHeader back title="Tinjau" />
        <QueryState error={query.error} onRetry={query.refetch} />
      </View>
    );
  }

  const label = periodLabel(period.label);
  const missing = period.expected_stages - period.measured_stages;

  const askClose = () =>
    confirm({
      title: `Tutup ${label}?`,
      message: [
        missing > 0 ? `Masih ada ${formatNumber(missing)} tahap yang belum diukur.` : null,
        'Periode yang ditutup hanya bisa dibuka lagi dari aplikasi web.',
      ]
        .filter(Boolean)
        .join(' '),
      confirmText: 'Tutup periode',
      destructive: true,
      onConfirm: () =>
        close.mutate(undefined, { onSuccess: () => router.dismissTo('/(tabs)/periode') }),
    });

  return (
    <View style={styles.screen}>
      <ScreenHeader back title={`Tinjau ${label}`} subtitle={dateRange(period.start, period.end)} />

      <ScrollView contentContainerStyle={styles.content}>
        <Totals period={period} />
        <Contributions groups={period.groups} total={period.actual} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {close.error && (
          <AppText color={Colors.danger} accessibilityLiveRegion="polite">
            {close.error.message}
          </AppText>
        )}
        {period.closed ? (
          <AppText color={Colors.textMuted} style={styles.closed}>
            Periode ditutup{period.closed_at ? ` pada ${formatDate(period.closed_at)}` : ''}.
          </AppText>
        ) : (
          can('realisasi.manage') && (
            <Button title="Tutup periode" variant="navy" icon={Lock} loading={close.isPending} onPress={askClose} />
          )
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  content: { padding: 16, gap: 12 },
  card: { gap: 12 },
  stats: { flexDirection: 'row', gap: 12 },
  alert: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: Radius.control, padding: 14 },
  between: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  tableRow: { flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: Colors.subtle, paddingTop: 10 },
  footer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  closed: { textAlign: 'center', paddingVertical: 8 },
});
