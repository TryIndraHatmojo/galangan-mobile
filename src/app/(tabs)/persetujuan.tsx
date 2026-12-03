// Approval queue for users with `realisasi.approve`: submissions from every project they can access.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Badge, Card, Message, QueryState, ScreenHeader } from '@/components/ui/basics';
import { submittedValue } from '@/components/submission-card';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { usePendingSubmissions } from '@/hooks/queries';
import { formatDateTime, periodLabel } from '@/lib/format';
import type { PendingSubmission } from '@/lib/types';
import { useAuth } from '@/providers/auth';

function SubmissionRow({ submission, own, onPress }: { submission: PendingSubmission; own: boolean; onPress: () => void }) {
  const files = submission.attachments.length;
  const extras = [files > 0 && `${files} lampiran`, submission.notes && 'Ada catatan'].filter(Boolean);

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <Card style={styles.card}>
        <View style={styles.top}>
          <View style={styles.flex}>
            <AppText size={13} color={Colors.textMuted}>
              {submission.project_name} · {periodLabel(submission.period_label)}
            </AppText>
            <AppText size={16} weight="bold">
              {submission.item_name}
            </AppText>
            <AppText>
              {submission.stage_name} · <AppText weight="bold">{submittedValue(submission)}</AppText>
            </AppText>
          </View>
          {own && <Badge label="Milik Anda" tone="neutral" />}
        </View>
        <AppText size={13} color={Colors.textMuted}>
          {submission.submitted_by.name} · {formatDateTime(submission.submitted_at)}
        </AppText>
        {extras.length > 0 && (
          <AppText size={12} color={Colors.textMuted}>
            {extras.join(' · ')}
          </AppText>
        )}
      </Card>
    </Pressable>
  );
}

export default function ApprovalScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const query = usePendingSubmissions();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  };

  const count = query.data?.length ?? 0;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Persetujuan"
        titleSize={22}
        subtitle={query.data ? `${count} pengajuan menunggu` : undefined}
      />
      {query.data ? (
        <FlatList
          data={query.data}
          keyExtractor={(entry) => String(entry.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          ListEmptyComponent={<Message title="Tidak ada pengajuan" detail="Pengajuan realisasi yang perlu disetujui akan muncul di sini." />}
          renderItem={({ item }) => (
            <SubmissionRow
              submission={item}
              own={item.submitted_by.id === user?.id}
              onPress={() =>
                router.push({ pathname: '/persetujuan/[submissionId]', params: { submissionId: item.id } })
              }
            />
          )}
        />
      ) : (
        <QueryState error={query.error} onRetry={query.refetch} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  list: { padding: 20, gap: 12, flexGrow: 1 },
  card: { gap: 6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  pressed: { opacity: 0.8 },
});
