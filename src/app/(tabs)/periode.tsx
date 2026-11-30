import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import {
  Badge,
  Card,
  Message,
  QueryState,
  ScreenHeader,
  SegmentedControl,
  Stat,
} from '@/components/ui/basics';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { usePeriods } from '@/hooks/queries';
import { dateRange, deviation, formatDate, formatNumber, percent, periodLabel } from '@/lib/format';
import type { Period } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { useProject } from '@/providers/project';

type Filter = 'open' | 'all';

// The period list only carries the number of measurements, not the expected stages.
function footnote(period: Period) {
  const count = formatNumber(period.measurement_count);
  if (period.closed) {
    return period.closed_at ? `Ditutup pada ${formatDate(period.closed_at)}.` : 'Periode ditutup.';
  }
  if (period.measurement_count === 0) return 'Belum ada pengukuran tahap.';
  if (period.partial) return `${count} tahap terukur. Belum lengkap.`;
  return `${count} dari ${count} tahap terukur. Siap ditinjau dan ditutup.`;
}

function badge(period: Period) {
  if (period.closed) return { label: 'Ditutup', tone: 'neutral' } as const;
  if (period.partial) return { label: 'Terbuka · parsial', tone: 'amber' } as const;
  return { label: 'Terbuka · lengkap', tone: 'success' } as const;
}

type PeriodCardProps = { period: Period; highlighted: boolean; onPress?: () => void };

function PeriodCard({ period, highlighted, onPress }: PeriodCardProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      <Card style={[styles.card, highlighted && styles.highlighted]}>
        <View style={styles.top}>
          <View style={styles.flex}>
            <AppText size={17} weight="bold">
              {periodLabel(period.label)}
            </AppText>
            <AppText size={13} color={Colors.textMuted}>
              {dateRange(period.start, period.end)}
            </AppText>
          </View>
          <Badge {...badge(period)} />
        </View>
        <View style={styles.stats}>
          <Stat label="Realisasi" value={percent(period.actual)} />
          <Stat label="Target" value={percent(period.target)} />
          <Stat
            label="Deviasi"
            value={deviation(period.deviation)}
            color={(period.deviation ?? 0) < 0 ? Colors.danger : Colors.text}
          />
        </View>
        <AppText size={12} color={Colors.textMuted} style={styles.footnote}>
          {footnote(period)}
        </AppText>
      </Card>
    </Pressable>
  );
}

export default function PeriodsScreen() {
  const router = useRouter();
  const { can } = useAuth();
  const { project, isLoading, error, refetch } = useProject();
  const query = usePeriods();
  const [filter, setFilter] = useState<Filter>('open');
  const [refreshing, setRefreshing] = useState(false);

  const all = query.data ?? [];
  const open = all.filter((period) => !period.closed);
  // The API sorts oldest first; the list shows the newest on top.
  const visible = [...(filter === 'open' ? open : all)].reverse();

  const refresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  const openPeriod = (period: Period) =>
    router.push({
      pathname: period.closed ? '/periode/[periodId]/tinjau' : '/periode/[periodId]',
      params: { periodId: period.id },
    });

  const body = () => {
    if (isLoading || error) return <QueryState error={error} onRetry={refetch} />;
    if (!project) return <Message title="Belum ada proyek" detail="Buat proyek dari aplikasi web." onRetry={refetch} />;
    if (!query.data) return <QueryState error={query.error} onRetry={query.refetch} />;

    return (
      <FlatList
        data={visible}
        keyExtractor={(period) => String(period.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListEmptyComponent={
          <AppText color={Colors.textMuted} style={styles.empty}>
            {filter === 'open' ? 'Tidak ada periode terbuka.' : 'Belum ada periode laporan.'}
          </AppText>
        }
        renderItem={({ item }) => (
          <PeriodCard
            period={item}
            highlighted={item.id === open[0]?.id}
            onPress={can('realisasi.manage') ? () => openPeriod(item) : undefined}
          />
        )}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader eyebrow={project?.code} title="Periode laporan" titleSize={22}>
        <SegmentedControl<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: `Terbuka · ${open.length}` },
            { value: 'all', label: `Semua · ${all.length}` },
          ]}
        />
      </ScreenHeader>
      {body()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { padding: 20, gap: 12 },
  empty: { textAlign: 'center', paddingVertical: 32 },
  card: { gap: 12 },
  highlighted: { borderColor: Colors.primary, borderWidth: 1.5 },
  pressed: { opacity: 0.8 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stats: { flexDirection: 'row', gap: 10 },
  footnote: { borderTopWidth: 1, borderTopColor: Colors.subtle, paddingTop: 10 },
});
