// Screen 4 "Pilih kelompok & item": used by the Input tab and by the pushed period route.
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronRight, ChevronUp, Search } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, TextInput, View } from 'react-native';

import { ProgressBar, QueryState, ScreenHeader } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { usePeriodDetail, useSubmissions } from '@/hooks/queries';
import { dateRange, exactPercent, formatNumber, percent, periodLabel } from '@/lib/format';
import { measuredCount } from '@/lib/progress';
import type { Group, Item } from '@/lib/types';

type GroupCardProps = {
  group: Group;
  items: Item[];
  /** Item ids that have a submission waiting for approval. */
  pendingItems: Set<string>;
  expanded: boolean;
  onToggle: () => void;
  onSelect: (item: Item) => void;
};

function GroupCard({ group, items, pendingItems, expanded, onToggle, onSelect }: GroupCardProps) {
  const stageCount = group.items[0]?.stages.length ?? 0;
  // Cancelled items cannot be filled, so they do not count towards completeness.
  const active = group.items.filter((item) => !item.cancelled);
  const measured = active.reduce((sum, item) => sum + measuredCount(item), 0);
  const expected = active.length * stageCount;
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={[styles.group, expanded && styles.groupExpanded]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onToggle}
        style={styles.groupHeader}>
        <View style={styles.groupTitle}>
          <AppText size={15} weight="bold" style={styles.flex}>
            {group.name}
          </AppText>
          <AppText size={15} weight="bold">
            {percent(group.progress)}
          </AppText>
          <Chevron size={18} color={Colors.textMuted} />
        </View>
        <ProgressBar value={group.progress} height={expanded ? 5 : 4} />
        {expanded && (
          <AppText size={12} color={Colors.textMuted}>
            Bobot {percent(group.weight)} · {active.length} item × {stageCount} tahap ·{' '}
            {measured === expected ? 'lengkap' : `${formatNumber(measured)}/${formatNumber(expected)} terukur`}
          </AppText>
        )}
      </Pressable>

      {expanded &&
        items.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => onSelect(item)}
            style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <View style={styles.flex}>
              <AppText weight="medium" color={item.cancelled ? Colors.textMuted : Colors.text}>
                {item.name}
              </AppText>
              <AppText size={12} color={Colors.textMuted}>
                Bobot {exactPercent(item.weight)} · {measuredCount(item)}/{item.stages.length} tahap
                {item.previous_progress !== null && ` · sebelumnya ${percent(item.previous_progress)}`}
              </AppText>
              {pendingItems.has(item.id) && (
                <AppText size={12} weight="bold" color={Colors.amberText}>
                  Menunggu persetujuan
                </AppText>
              )}
            </View>
            {item.cancelled ? (
              <AppText size={12} weight="bold" color={Colors.amberText} style={styles.cancelled}>
                Dibatalkan
              </AppText>
            ) : (
              <AppText weight="bold">{percent(item.progress)}</AppText>
            )}
            <ChevronRight size={18} color={Colors.textMuted} />
          </Pressable>
        ))}
    </View>
  );
}

export function PeriodInput({ periodId, back }: { periodId: number; back?: boolean }) {
  const router = useRouter();
  const query = usePeriodDetail(periodId);
  const submissions = useSubmissions(periodId);
  const [search, setSearch] = useState('');
  // `null` until the user toggles something: the first group starts open.
  const [opened, setOpened] = useState<string[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const period = query.data;
  if (!period) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Input" back={back} />
        <QueryState error={query.error} onRetry={query.refetch} />
      </View>
    );
  }

  const term = search.trim().toLowerCase();
  // Heaviest group first, as in the design.
  const groups = [...period.groups].sort((a, b) => b.weight - a.weight);
  const rows = groups
    .map((group) => ({
      group,
      items: term ? group.items.filter((item) => item.name.toLowerCase().includes(term)) : group.items,
    }))
    .filter((row) => !term || row.items.length > 0);

  const pendingItems = new Set(
    (submissions.data ?? []).filter((entry) => entry.status === 'pending').map((entry) => entry.item_id),
  );

  const open = opened ?? (groups[0] ? [groups[0].id] : []);
  const toggle = (id: string) =>
    setOpened(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([query.refetch(), submissions.refetch()]);
    setRefreshing(false);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        back={back}
        title={`Input ${periodLabel(period.label)}`}
        subtitle={`${dateRange(period.start, period.end)}${period.closed ? ' · Ditutup' : ''}`}
        right={
          <Button
            title="Tinjau"
            variant="outline"
            style={styles.review}
            onPress={() =>
              router.push({ pathname: '/periode/[periodId]/tinjau', params: { periodId } })
            }
          />
        }>
        <View style={styles.completeness}>
          <View style={styles.completenessRow}>
            <AppText size={13} color={Colors.textMuted}>
              Kelengkapan pengukuran
            </AppText>
            <AppText size={13} weight="bold">
              {formatNumber(period.measured_stages)} / {formatNumber(period.expected_stages)} tahap
            </AppText>
          </View>
          <ProgressBar
            value={period.expected_stages ? (period.measured_stages / period.expected_stages) * 100 : 0}
          />
        </View>
        <View style={styles.search}>
          <Search size={18} color={Colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Cari item, misalnya generator"
            placeholderTextColor={Colors.textSubtle}
            accessibilityLabel="Cari item"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
        </View>
      </ScreenHeader>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.group.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListEmptyComponent={
          <AppText color={Colors.textMuted} style={styles.empty}>
            {term ? 'Tidak ada item yang cocok.' : 'Belum ada kelompok pekerjaan.'}
          </AppText>
        }
        renderItem={({ item: row }) => (
          <GroupCard
            group={row.group}
            items={row.items}
            pendingItems={pendingItems}
            expanded={term ? true : open.includes(row.group.id)}
            onToggle={() => toggle(row.group.id)}
            onSelect={(item) =>
              router.push({
                pathname: '/periode/[periodId]/[itemId]',
                params: { periodId, itemId: item.id },
              })
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  review: { minHeight: 44, paddingHorizontal: 16 },
  completeness: { gap: 6 },
  completenessRow: { flexDirection: 'row', justifyContent: 'space-between' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.control,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, height: '100%', fontFamily: Fonts.regular, fontSize: 15, color: Colors.text },
  list: { padding: 16, gap: 10 },
  empty: { textAlign: 'center', paddingVertical: 32 },
  group: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  groupExpanded: { borderColor: Colors.primary },
  groupHeader: { padding: 14, gap: 10 },
  groupTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.subtle,
  },
  pressed: { backgroundColor: Colors.background },
  cancelled: {
    backgroundColor: Colors.amberBg,
    borderRadius: Radius.chip,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
