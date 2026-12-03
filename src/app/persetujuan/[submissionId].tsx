// Review one stage submission: value, notes and files, then approve or reject it.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttachmentList } from '@/components/attachment-list';
import { submittedValue } from '@/components/submission-card';
import { Card, Message, QueryState, ScreenHeader } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { useApproveSubmission, usePendingSubmissions, useRejectSubmission } from '@/hooks/queries';
import { confirm } from '@/lib/dialog';
import { formatDateTime, periodLabel } from '@/lib/format';
import { useAuth } from '@/providers/auth';

const MAX_REVIEW_NOTE = 1000;

export default function ReviewScreen() {
  const { submissionId } = useLocalSearchParams<{ submissionId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const query = usePendingSubmissions();
  const approve = useApproveSubmission();
  const reject = useRejectSubmission();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const submission = query.data?.find((entry) => entry.id === Number(submissionId));

  if (!submission) {
    return (
      <View style={styles.screen}>
        <ScreenHeader back title="Pengajuan" />
        {query.data ? (
          <Message title="Pengajuan tidak ditemukan" detail="Mungkin sudah diproses oleh pengguna lain." />
        ) : (
          <QueryState error={query.error} onRetry={query.refetch} />
        )}
      </View>
    );
  }

  const own = submission.submitted_by.id === user?.id;
  const busy = approve.isPending || reject.isPending;
  const error = approve.error ?? reject.error;
  const target = { projectId: submission.project_id, id: submission.id };

  const onApprove = () =>
    confirm({
      title: 'Setujui pengajuan?',
      message: `Realisasi "${submission.stage_name}" pada "${submission.item_name}" akan masuk ke progres proyek.`,
      confirmText: 'Setujui',
      onConfirm: () => approve.mutate(target, { onSuccess: () => router.back() }),
    });

  const onReject = () => reject.mutate({ ...target, note: reason.trim() }, { onSuccess: () => router.back() });

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScreenHeader
        back
        overline={`${submission.project_name} · ${periodLabel(submission.period_label)}`}
        title={submission.item_name}
        titleSize={18}
      />

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Card style={styles.card}>
          <AppText size={12} color={Colors.textMuted}>
            Diinput oleh
          </AppText>
          <AppText weight="bold">{submission.submitted_by.name}</AppText>
          <AppText size={13} color={Colors.textMuted}>
            {formatDateTime(submission.submitted_at)}
          </AppText>
        </Card>

        <Card style={styles.card}>
          <AppText weight="bold">Realisasi yang diajukan</AppText>
          <View style={styles.value}>
            <AppText style={styles.grow}>{submission.stage_name}</AppText>
            <AppText size={18} weight="bold" color={submission.value === null ? Colors.textMuted : Colors.text}>
              {submittedValue(submission)}
            </AppText>
          </View>
        </Card>

        {submission.notes && (
          <Card style={styles.card}>
            <AppText weight="bold">Catatan</AppText>
            <AppText>{submission.notes}</AppText>
          </Card>
        )}

        {submission.attachments.length > 0 && (
          <Card style={styles.card}>
            <AppText weight="bold">Lampiran</AppText>
            <AttachmentList attachments={submission.attachments} />
          </Card>
        )}

        {own && (
          <AppText color={Colors.amberText} style={styles.notice}>
            Pengajuan sendiri harus disetujui atau ditolak oleh pengguna lain.
          </AppText>
        )}

        {rejecting && !own && (
          <View style={styles.card}>
            <AppText weight="bold">Alasan penolakan</AppText>
            <TextInput
              value={reason}
              onChangeText={setReason}
              editable={!busy}
              multiline
              maxLength={MAX_REVIEW_NOTE}
              placeholder="Tulis alasan agar penginput bisa memperbaiki"
              placeholderTextColor={Colors.textMuted}
              accessibilityLabel="Alasan penolakan"
              style={styles.input}
              textAlignVertical="top"
              autoFocus
            />
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {error && (
          <AppText color={Colors.danger} accessibilityLiveRegion="polite">
            {error.message}
          </AppText>
        )}
        <View style={styles.actions}>
          {rejecting ? (
            <>
              <Button title="Batal" variant="outline" disabled={busy} onPress={() => setRejecting(false)} />
              <Button
                title="Kirim penolakan"
                onPress={onReject}
                loading={reject.isPending}
                disabled={own || reason.trim().length === 0}
                style={styles.grow}
              />
            </>
          ) : (
            <>
              <Button title="Tolak" variant="outline" disabled={own || busy} onPress={() => setRejecting(true)} />
              <Button
                title="Setujui"
                onPress={onApprove}
                loading={approve.isPending}
                disabled={own || busy}
                style={styles.grow}
              />
            </>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  body: { padding: 16, gap: 12 },
  card: { gap: 8 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  notice: { backgroundColor: Colors.amberBg, borderRadius: Radius.chip, padding: 12 },
  input: {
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
  grow: { flex: 1 },
});
