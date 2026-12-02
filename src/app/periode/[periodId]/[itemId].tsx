// Screen 5 "Isi realisasi tahap".
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttachmentList } from '@/components/attachment-list';
import { AttachmentPicker } from '@/components/attachment-picker';
import { StageRow } from '@/components/stage-row';
import { SubmissionCard } from '@/components/submission-card';
import { Badge, Message, QueryState, ScreenHeader, Stat } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { usePeriodDetail, useSubmissions, useSubmitRealization } from '@/hooks/queries';
import { MAX_NOTES } from '@/lib/attachments';
import { confirm } from '@/lib/dialog';
import { formatDateTime, percent, periodLabel, points } from '@/lib/format';
import { itemPreview } from '@/lib/progress';
import type { LocalFile } from '@/lib/types';
import { useAuth } from '@/providers/auth';

export default function StageInputScreen() {
  const params = useLocalSearchParams<{ periodId: string; itemId: string }>();
  const periodId = Number(params.periodId);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { can, user } = useAuth();
  const query = usePeriodDetail(periodId);
  const history = useSubmissions(periodId);
  const save = useSubmitRealization(periodId);

  // Only what the user changed, keyed by stage id.
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [documents, setDocuments] = useState<LocalFile[]>([]);
  // The pending submission whose values were copied into the form, so it happens once.
  // True once the user edits something, as opposed to values copied from a pending submission.
  const [touched, setTouched] = useState(false);
  const [seededId, setSeededId] = useState<number | null>(null);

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
  const itemSubmissions = (history.data ?? []).filter((entry) => entry.item_id === params.itemId);
  // Sending again while one is pending updates that submission on the server.
  const pending = itemSubmissions.find((entry) => entry.status === 'pending' && entry.submitted_by.id === user?.id);
  const latest = itemSubmissions[0];
  const rejection = !pending && latest?.status === 'rejected' ? latest : null;

  if (pending && pending.id !== seededId) {
    setSeededId(pending.id);
    setEdits(pending.values);
    setNotes(pending.notes ?? '');
  }

  const hasChanges = Object.keys(changes).length > 0;
  const dirty = touched;

  usePreventRemove(dirty && !saved, ({ repeat }) => {
    confirm({
      title: 'Buang perubahan?',
      message: 'Perubahan pada item ini belum dikirim.',
      confirmText: 'Buang',
      destructive: true,
      onConfirm: () => {
        setTouched(false);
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

  const stageNames = Object.fromEntries(item.stages.map((stage) => [stage.id, stage.name]));

  const submit = () =>
    save.mutate(
      { item: item.id, values: changes, notes, photos, documents },
      { onSuccess: () => setSaved(true) },
    );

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
            {preview.measured} dari {stages.length} tahap terukur · pratinjau, progres resmi berubah setelah disetujui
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
        {pending && (
          <View style={styles.pending}>
            <Badge label="Menunggu persetujuan" tone="amber" />
            <AppText size={13} color={Colors.amberText}>
              Dikirim {formatDateTime(pending.submitted_at)}. Mengirim lagi memperbarui pengajuan ini; lampiran lama tetap tersimpan.
            </AppText>
            <AttachmentList attachments={pending.attachments} />
          </View>
        )}
        {rejection && (
          <AppText color={Colors.dangerText} style={styles.notice}>
            Pengajuan {formatDateTime(rejection.submitted_at)} ditolak oleh {rejection.reviewed_by ?? 'penyetuju'}
            {rejection.review_note ? `: ${rejection.review_note}` : '.'}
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
            onChange={(value) => {
              setTouched(true);
              setEdits((previous) => ({ ...previous, [stage.id]: value }));
            }}
          />
        ))}

        {editable && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <AppText weight="bold">Catatan</AppText>
              <AppText size={12} color={Colors.textMuted}>
                {notes.length}/{MAX_NOTES}
              </AppText>
            </View>
            <TextInput
              value={notes}
              onChangeText={(text) => {
                setTouched(true);
                setNotes(text);
              }}
              editable={!save.isPending}
              multiline
              maxLength={MAX_NOTES}
              placeholder="Tulis keterangan pekerjaan (opsional)"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Catatan"
              style={styles.notes}
              textAlignVertical="top"
            />
            <AttachmentPicker
              photos={photos}
              documents={documents}
              onChange={(next) => {
                setTouched(true);
                setPhotos(next.photos);
                setDocuments(next.documents);
              }}
              disabled={save.isPending}
            />
          </View>
        )}

        {itemSubmissions.length > 0 && (
          <View style={styles.section}>
            <AppText weight="bold">Riwayat pengajuan</AppText>
            {itemSubmissions.map((entry) => (
              <SubmissionCard key={entry.id} submission={entry} stageNames={stageNames} />
            ))}
          </View>
        )}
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
              title="Kirim untuk persetujuan"
              onPress={submit}
              loading={save.isPending}
              disabled={!hasChanges}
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
  pending: { backgroundColor: Colors.amberBg, borderRadius: Radius.chip, padding: 12, gap: 8, alignItems: 'flex-start' },
  section: { gap: 10, marginTop: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  notes: {
    minHeight: 96,
    padding: 12,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    color: Colors.text,
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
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
