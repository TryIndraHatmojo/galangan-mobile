// Screen 5 "Realisasi item": approved progress and the stages; each stage is submitted on its own.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StageCard } from '@/components/stage-card';
import { Message, QueryState, ScreenHeader, Stat } from '@/components/ui/basics';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { usePeriodDetail } from '@/hooks/queries';
import { percent, periodLabel, points } from '@/lib/format';
import { measuredCount } from '@/lib/progress';

export default function ItemScreen() {
  const params = useLocalSearchParams<{ periodId: string; itemId: string }>();
  const periodId = Number(params.periodId);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const query = usePeriodDetail(periodId);
  const [refreshing, setRefreshing] = useState(false);

  const period = query.data;
  const group = period?.groups.find((g) => g.items.some((i) => i.id === params.itemId));
  const item = group?.items.find((i) => i.id === params.itemId);

  if (!period || !item || !group) {
    return (
      <View style={styles.screen}>
        <ScreenHeader back title="Isi realisasi" />
        {period ? (
          <Message title="Item tidak ditemukan" />
        ) : (
          <QueryState error={query.error} onRetry={query.refetch} />
        )}
      </View>
    );
  }

  const refresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        back
        overline={`${group.name} · ${periodLabel(period.label)}`}
        title={item.name}
        titleSize={18}>
        <View style={styles.summary}>
          <View style={styles.stats}>
            <Stat
              label="Progres item"
              value={percent(item.progress)}
              size={22}
              color={Colors.mint}
              labelColor={Colors.onNavyMuted}
            />
            <Stat
              label="Kontribusi"
              value={points(item.contribution)}
              size={22}
              color={Colors.surface}
              labelColor={Colors.onNavyMuted}
            />
            <Stat
              label="Bobot item"
              value={percent(item.weight)}
              size={22}
              color={Colors.surface}
              labelColor={Colors.onNavyMuted}
            />
          </View>
          <AppText size={12} color={Colors.onNavyMuted}>
            {measuredCount(item)} dari {item.stages.length} tahap terukur · hanya nilai yang sudah disetujui
          </AppText>
          <AppText size={12} color={Colors.onNavyMuted}>
            {item.previous_progress === null
              ? 'Belum ada progres dari periode sebelumnya'
              : `Progres item sebelumnya ${percent(item.previous_progress)}`}
          </AppText>
        </View>
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        {period.closed && (
          <AppText color={Colors.dangerText} style={styles.notice}>
            Periode sudah ditutup. Nilai hanya bisa dilihat.
          </AppText>
        )}
        {item.cancelled && (
          <AppText color={Colors.dangerText} style={styles.notice}>
            Item ini dibatalkan pada revisi periode ini. Nilai hanya bisa dilihat.
          </AppText>
        )}
        <AppText size={12} color={Colors.textMuted}>
          Pilih tahap untuk mengisi realisasinya.
        </AppText>
        {item.stages.map((stage) => (
          <StageCard
            key={stage.id}
            stage={stage}
            onPress={() =>
              router.push({
                pathname: '/periode/[periodId]/[itemId]/[stageId]',
                params: { periodId, itemId: item.id, stageId: stage.id },
              })
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  summary: { backgroundColor: Colors.navy800, borderRadius: Radius.hero, padding: 16, gap: 10 },
  stats: { flexDirection: 'row', gap: 8 },
  list: { padding: 16, gap: 8 },
  notice: { backgroundColor: Colors.dangerBg, borderRadius: Radius.chip, padding: 12 },
});
