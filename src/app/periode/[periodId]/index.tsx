import { useLocalSearchParams } from 'expo-router';

import { PeriodInput } from '@/components/period-input';

export default function PeriodInputScreen() {
  const { periodId } = useLocalSearchParams<{ periodId: string }>();

  return <PeriodInput periodId={Number(periodId)} back />;
}
