// Screen 5b "Isi realisasi tahap": one stage value with notes and attachments, sent for approval.
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttachmentList } from '@/components/attachment-list';
import { AttachmentPicker } from '@/components/attachment-picker';
import { StageRow } from '@/components/stage-row';
import { SubmissionCard } from '@/components/submission-card';
import { Badge, Message, QueryState, ScreenHeader } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { usePeriodDetail, useSubmissions, useSubmitRealization } from '@/hooks/queries';
import { MAX_NOTES } from '@/lib/attachments';
import { confirm } from '@/lib/dialog';
import { formatDateTime, percent, periodLabel } from '@/lib/format';
import { itemPreview } from '@/lib/progress';
import type { Group, Item, LocalFile, PeriodDetail, Stage, Submission } from '@/lib/types';
import { useAuth } from '@/providers/auth';

export default function StageInputScreen() {
  const params = useLocalSearchParams<{ periodId: string; itemId: string; stageId: string }>();
  const periodId = Number(params.periodId);
  const query = usePeriodDetail(periodId);
  const history = useSubmissions(periodId);

  const period = query.data;
  const group = period?.groups.find((g) => g.items.some((i) => i.id === params.itemId));
  const item = group?.items.find((i) => i.id === params.itemId);
  const stage = item?.stages.find((s) => s.id === params.stageId);

  // The form starts from a pending submission, so it waits for the history.
  if (!period || !group || !item || !stage || history.isLoading) {
    return (
      <View style={styles.screen}>
        <ScreenHeader back title="Isi realisasi" />
        {period && !stage ? (
          <Message title="Tahap tidak ditemukan" />
        ) : (
          <QueryState error={query.error} onRetry={query.refetch} />
        )}
      </View>
    );
  }

  const submissions = (history.data ?? []).filter(
    (entry) => entry.item_id === item.id && entry.stage_id === stage.id,
  );

  return (
    <StageForm period={period} group={group} item={item} stage={stage} submissions={submissions} />
  );
}

type StageFormProps = {
  period: PeriodDetail;
  group: Group;
  item: Item;
  stage: Stage;
  /** This stage's history, newest first. */
  submissions: Submission[];
};

function StageForm({ period, group, item, stage, submissions }: StageFormProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { can, user } = useAuth();
  const save = useSubmitRealization(period.id);

  // Sending again while one is pending updates that submission on the server.
  const pending = submissions.find((entry) => entry.status === 'pending' && entry.submitted_by.id === user?.id);
  const latest = submissions[0];
  const rejection = !pending && latest?.status === 'rejected' ? latest : null;

  const [value, setValue] = useState(pending ? pending.value : stage.value);
  const [notes, setNotes] = useState(pending?.notes ?? '');
  const [photos, setPhotos] = useState<LocalFile[]>([]);
  const [documents, setDocuments] = useState<LocalFile[]>([]);
  // True once the user edits something, as opposed to values copied from a pending submission.
  const [touched, setTouched] = useState(false);
  const [saved, setSaved] = useState(false);

  usePreventRemove(touched && !saved, ({ repeat }) => {
    confirm({
      title: 'Buang perubahan?',
      message: 'Perubahan pada tahap ini belum dikirim.',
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

  const editable = can('realisasi.manage') && !period.closed && !item.cancelled;
  const preview = itemPreview(
    item,
    item.stages.map((other) => (other.id === stage.id ? { ...other, value } : other)),
  );
  // An empty value on an unmeasured stage would have nothing to change.
  const sendable = touched && !(value === null && stage.value === null);

  const submit = () =>
    save.mutate(
      { item: item.id, stage: stage.id, value, notes, photos, documents },
      { onSuccess: () => setSaved(true) },
    );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        back
        overline={`${item.name} · ${periodLabel(period.label)}`}
        title={stage.name}
        titleSize={18}
        subtitle={group.name}
      />

      {/* Only the scroll area avoids the keyboard, so the footer stays put underneath it. */}
      <KeyboardAvoidingView behavior="padding" style={styles.body}>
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

          <StageRow
            stage={stage}
            value={value}
            disabled={!editable || save.isPending}
            onChange={(next) => {
              setTouched(true);
              setValue(next);
            }}
          />
          <AppText size={12} color={Colors.textMuted}>
            Pratinjau progres item {percent(preview.progress)}. Progres resmi berubah setelah disetujui.
          </AppText>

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

          {submissions.length > 0 && (
            <View style={styles.section}>
              <AppText weight="bold">Riwayat pengajuan</AppText>
              {submissions.map((entry) => (
                <SubmissionCard key={entry.id} submission={entry} />
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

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
              disabled={!sendable}
              style={styles.save}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  body: { flex: 1 },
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
