// Screen 5 "Isi realisasi tahap".
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StageRow } from '@/components/stage-row';
import { Message, QueryState, ScreenHeader, Stat } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { usePeriodDetail, useSaveMeasurements } from '@/hooks/queries';
import { confirm } from '@/lib/dialog';
import { percent, periodLabel, points } from '@/lib/format';
import { itemPreview } from '@/lib/progress';
import { useAuth } from '@/providers/auth';

export default function StageInputScreen() {
  const params = useLocalSearchParams<{ periodId: string; itemId: string }>();
  const periodId = Number(params.periodId);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { can } = useAuth();
  const query = usePeriodDetail(periodId);
  const save = useSaveMeasurements(periodId);

  // Only what the user changed, keyed by stage id.
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const period = query.data;
  const group = period?.groups.find((g) => g.items.some((i) => i.id === params.itemId));
  const item = group?.items.find((i) => i.id === params.itemId);

  const stages = (item?.stages ?? []).map((stage) =>
    stage.id in edits ? { ...stage, value: edits[stage.id] } : stage,
  );
  const changes = Object.fromEntries(
    stages
      .filter((stage, index) => stage.value !== item?.stages[index].value)
      .map((stage) => [stage.id, stage.value]),
  );
  const dirty = Object.keys(changes).length > 0;

  usePreventRemove(dirty && !saved, ({ repeat }) => {
    confirm({
      title: 'Buang perubahan?',
      message: 'Perubahan pada item ini belum disimpan.',
      confirmText: 'Buang',
      destructive: true,
      onConfirm: () => {
        setEdits({});
        repeat();
      },
    });
  });

  // Leave only after the guard above has been switched off.
  useEffect(() => {
    if (saved) router.back();
  }, [saved, router]);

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

  const preview = itemPreview(item, stages);
  const editable = can('realisasi.manage') && !period.closed && !item.cancelled;

  const submit = () =>
    save.mutate({ item: item.id, values: changes }, { onSuccess: () => setSaved(true) });

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScreenHeader
        back
        overline={`${group.name} · ${periodLabel(period.label)}`}
        title={item.name}
        titleSize={18}>
        <View style={styles.summary}>
          <View style={styles.stats}>
            <Stat
              label="Progres item"
              value={percent(preview.progress)}
              size={22}
              color={Colors.mint}
              labelColor={Colors.onNavyMuted}
            />
            <Stat
              label="Kontribusi"
              value={points(preview.contribution)}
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
            {preview.measured} dari {stages.length} tahap terukur · pratinjau diperbarui setiap kali nilai diubah
          </AppText>
          <AppText size={12} color={Colors.onNavyMuted}>
            {item.previous_progress === null
              ? 'Belum ada progres dari periode sebelumnya'
              : `Progres item sebelumnya ${percent(item.previous_progress)}`}
          </AppText>
        </View>
      </ScreenHeader>

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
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
        <View style={styles.columns}>
          <AppText size={12} color={Colors.textMuted}>
            Tahap · bobot
          </AppText>
          <AppText size={12} color={Colors.textMuted}>
            Realisasi (0–100%)
          </AppText>
        </View>
        {stages.map((stage) => (
          <StageRow
            key={stage.id}
            stage={stage}
            active={stage.id === activeId}
            disabled={!editable || save.isPending}
            onActivate={() => setActiveId(stage.id)}
            onChange={(value) => setEdits((previous) => ({ ...previous, [stage.id]: value }))}
          />
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {save.error && (
          <AppText color={Colors.danger} accessibilityLiveRegion="polite">
            {save.error.message}
          </AppText>
        )}
        <View style={styles.actions}>
          <Button title={editable ? 'Batal' : 'Kembali'} variant="outline" onPress={() => router.back()} />
          {editable && (
            <Button
              title="Simpan realisasi"
              onPress={submit}
              loading={save.isPending}
              disabled={!dirty}
              style={styles.save}
            />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  summary: { backgroundColor: Colors.navy800, borderRadius: Radius.hero, padding: 16, gap: 10 },
  stats: { flexDirection: 'row', gap: 8 },
  list: { padding: 16, gap: 8 },
  notice: { backgroundColor: Colors.dangerBg, borderRadius: Radius.chip, padding: 12 },
  columns: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  footer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  save: { flex: 1 },
});
