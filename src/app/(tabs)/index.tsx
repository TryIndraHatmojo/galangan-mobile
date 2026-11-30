import { useRouter } from 'expo-router';
import { Bell, ChevronDown, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProjectSheet } from '@/components/project-sheet';
import { SCurveChart } from '@/components/s-curve-chart';
import { Badge, Card, Message, ProgressBar, QueryState, Stat } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { usePeriodDetail, usePeriods, useSummary } from '@/hooks/queries';
import { dateRange, deviation, formatNumber, percent, periodLabel, points } from '@/lib/format';
import type { Period, PeriodDetail } from '@/lib/types';
import { useAuth } from '@/providers/auth';
import { useProject } from '@/providers/project';

function HeroCard({ period, detail }: { period: Period; detail?: PeriodDetail }) {
  return (
    <View style={styles.hero}>
      <View style={styles.between}>
        <AppText size={13} color={Colors.onNavyMuted} style={styles.flex}>
          {/* An unnamed period is labelled by its end date, which the range already shows. */}
          {period.label !== period.end && `${periodLabel(period.label)} · `}
          {dateRange(period.start, period.end)}
        </AppText>
        <Badge label={period.closed ? 'Ditutup' : 'Terbuka'} tone="navy" />
      </View>

      <View style={styles.figure}>
        <AppText size={48} weight="bold" color={Colors.surface} style={styles.figureNumber}>
          {period.actual === null ? '–' : formatNumber(period.actual, 2)}
          {period.actual !== null && (
            <AppText size={24} weight="bold" color={Colors.surface}>
              %
            </AppText>
          )}
        </AppText>
        <AppText size={13} color={Colors.onNavyMuted} style={styles.figureCaption}>
          realisasi fisik
        </AppText>
      </View>

      <ProgressBar
        value={period.actual}
        marker={period.target}
        height={10}
        color={Colors.mint}
        track={Colors.navyTrack}
      />

      <View style={styles.stats}>
        <Stat label="Target" value={percent(period.target)} color={Colors.target} labelColor={Colors.onNavyMuted} />
        <Stat
          label="Deviasi"
          value={deviation(period.deviation)}
          color={(period.deviation ?? 0) < 0 ? Colors.dangerOnNavy : Colors.mint}
          labelColor={Colors.onNavyMuted}
        />
        {detail && (
          <Stat
            label="Tahap terukur"
            value={`${formatNumber(detail.measured_stages)}/${formatNumber(detail.expected_stages)}`}
            color={Colors.surface}
            labelColor={Colors.onNavyMuted}
          />
        )}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { can } = useAuth();
  const { project, projects, isLoading, error, refetch } = useProject();
  const [sheet, setSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const summary = useSummary();
  const periods = usePeriods();
  // The period to fill in is the oldest open one.
  const openPeriod = periods.data?.find((period) => !period.closed);
  // The headline figures show the latest measured period.
  const current =
    summary.data?.current ??
    periods.data?.findLast((period) => period.actual !== null) ??
    openPeriod;
  const detail = usePeriodDetail(current?.id);

  const canInput = can('realisasi.manage');
  const canSummary = can('ringkasan.view');
  const topGroups = [...(detail.data?.groups ?? [])].sort((a, b) => b.weight - a.weight).slice(0, 3);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetch(),
      periods.refetch(),
      canSummary && summary.refetch(),
      canInput && current && detail.refetch(),
    ]);
    setRefreshing(false);
  };

  const openInput = (periodId: number) =>
    router.push({ pathname: '/periode/[periodId]', params: { periodId } });

  const body = () => {
    if (!can('realisasi.manage') && !canSummary) {
      return <Message title="Tidak punya akses" detail="Akun Anda belum diberi akses ke data proyek." />;
    }
    if (isLoading || error) return <QueryState error={error} onRetry={refetch} />;
    if (!project) {
      return <Message title="Belum ada proyek" detail="Buat proyek dari aplikasi web." onRetry={refetch} />;
    }
    if (!periods.data) return <QueryState error={periods.error} onRetry={periods.refetch} />;
    if (periods.data.length === 0) {
      return <Message title="Belum ada periode laporan" detail="Buat periode dari aplikasi web." />;
    }

    return (
      <>
        {current && <HeroCard period={current} detail={detail.data} />}

        {canSummary &&
          (summary.data ? (
            <Card style={styles.chart}>
              <SCurveChart history={summary.data.history} />
            </Card>
          ) : (
            <Card>
              <QueryState error={summary.error} onRetry={summary.refetch} />
            </Card>
          ))}

        {canInput && openPeriod && (
          <Button
            title={`Isi realisasi ${periodLabel(openPeriod.label)}`}
            icon={Pencil}
            onPress={() => openInput(openPeriod.id)}
          />
        )}

        {canInput && current && detail.data && topGroups.length > 0 && (
          <>
            <View style={[styles.between, styles.section]}>
              <AppText size={16} weight="bold" style={styles.flex}>
                Kelompok berbobot terbesar
              </AppText>
              <Pressable accessibilityRole="link" hitSlop={10} onPress={() => openInput(current.id)}>
                <AppText weight="bold" color={Colors.primary}>
                  Lihat semua ({detail.data.groups.length})
                </AppText>
              </Pressable>
            </View>

            {topGroups.map((group) => (
              <Card key={group.id} style={styles.group}>
                <View style={styles.between}>
                  <AppText size={15} weight="bold" style={styles.flex}>
                    {group.name}
                  </AppText>
                  <AppText size={15} weight="bold">
                    {percent(group.progress)}
                  </AppText>
                </View>
                <ProgressBar value={group.progress} />
                <AppText size={12} color={Colors.textMuted}>
                  Bobot {percent(group.weight)} · kontribusi {points(group.contribution)}
                </AppText>
              </Card>
            ))}
          </>
        )}
      </>
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pilih proyek"
          disabled={projects.length === 0}
          onPress={() => setSheet(true)}
          style={styles.flex}>
          <AppText size={12} weight="semibold" color={Colors.textMuted} style={styles.code}>
            {project?.code ?? 'Monitoring Galangan'}
          </AppText>
          <View style={styles.projectRow}>
            <AppText size={18} weight="bold" numberOfLines={2} style={styles.projectName}>
              {project?.name ?? 'Beranda'}
            </AppText>
            {project && <ChevronDown size={18} color={Colors.textMuted} />}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifikasi"
          onPress={() => router.push('/notifikasi')}
          style={styles.bell}>
          <Bell size={20} color={Colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        {body()}
      </ScrollView>

      <ProjectSheet visible={sheet} onClose={() => setSheet(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  code: { letterSpacing: 0.6, textTransform: 'uppercase' },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  projectName: { flexShrink: 1 },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  hero: { backgroundColor: Colors.navy800, borderRadius: Radius.hero, padding: 18, gap: 14 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  figure: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  figureNumber: { lineHeight: 56 },
  figureCaption: { marginBottom: 10 },
  stats: { flexDirection: 'row', gap: 10 },
  chart: { borderRadius: Radius.hero },
  section: { marginTop: 8 },
  group: { gap: 10 },
});
