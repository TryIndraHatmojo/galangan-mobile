import { View, StyleSheet } from 'react-native';

import { PeriodInput } from '@/components/period-input';
import { Message, QueryState, ScreenHeader } from '@/components/ui/basics';
import { Colors } from '@/constants/theme';
import { usePeriods } from '@/hooks/queries';
import { useProject } from '@/providers/project';

export default function InputTab() {
  const { project, isLoading, error, refetch } = useProject();
  const periods = usePeriods();
  const openPeriod = periods.data?.find((period) => !period.closed);

  // `key` resets search and accordion state when the period changes.
  if (openPeriod) return <PeriodInput key={openPeriod.id} periodId={openPeriod.id} />;

  const body = () => {
    if (isLoading || error) return <QueryState error={error} onRetry={refetch} />;
    if (!project) return <Message title="Belum ada proyek" detail="Buat proyek dari aplikasi web." onRetry={refetch} />;
    if (!periods.data) return <QueryState error={periods.error} onRetry={periods.refetch} />;
    if (periods.data.length === 0) {
      return (
        <Message
          title="Belum ada periode laporan"
          detail="Buat periode dari aplikasi web."
          onRetry={periods.refetch}
        />
      );
    }
    return (
      <Message
        title="Tidak ada periode terbuka"
        detail="Semua periode sudah ditutup. Buat periode baru dari aplikasi web."
        onRetry={periods.refetch}
      />
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Input" />
      {body()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
});
