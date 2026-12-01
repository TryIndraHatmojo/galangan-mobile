import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { exactPercent, periodLabel } from '@/lib/format';
import { clampValue } from '@/lib/progress';
import type { Stage } from '@/lib/types';

const QUICK_VALUES = [0, 25, 50, 75, 100];
// Up to three digits and four decimals, comma or dot.
const TYPED_VALUE = /^\d{0,3}([.,]\d{0,4})?$/;

type StageRowProps = {
  stage: Stage;
  active: boolean;
  disabled: boolean;
  onActivate: () => void;
  onChange: (value: number | null) => void;
};

export function StageRow({ stage, active, disabled, onActivate, onChange }: StageRowProps) {
  // Text being typed; `null` while the field is not being edited.
  const [draft, setDraft] = useState<string | null>(null);
  const { value, previous } = stage;
  const lower = previous !== null && value !== null && value < previous.value;

  const set = (next: number | null) => {
    setDraft(null);
    onActivate();
    onChange(next);
  };

  const type = (text: string) => {
    const raw = text.replace('%', '');
    if (!TYPED_VALUE.test(raw)) return;
    const number = Number(raw.replace(',', '.'));
    if (number > 100) {
      setDraft('100');
      onChange(100);
      return;
    }
    setDraft(raw);
    onChange(raw === '' || Number.isNaN(number) ? null : clampValue(number));
  };

  const stepButton = (delta: number, label: string, Icon: typeof Plus) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${stage.name}`}
      disabled={disabled}
      onPress={() => set(clampValue((value ?? 0) + delta))}
      style={({ pressed }) => [styles.step, pressed && styles.pressed, disabled && styles.disabled]}>
      <Icon size={20} color={Colors.text} />
    </Pressable>
  );

  return (
    <View style={[styles.card, active && styles.active]}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={onActivate} style={styles.name}>
          <AppText weight="bold">{stage.name}</AppText>
          <AppText size={12} color={Colors.textMuted}>
            Bobot {exactPercent(stage.weight)}
          </AppText>
        </Pressable>

        {stepButton(-1, 'Kurangi', Minus)}
        <TextInput
          value={draft ?? (value === null ? '' : exactPercent(value))}
          placeholder="–"
          placeholderTextColor={Colors.textMuted}
          accessibilityLabel={`Realisasi ${stage.name} dalam persen`}
          editable={!disabled}
          keyboardType="decimal-pad"
          selectTextOnFocus
          onFocus={() => {
            setDraft(value === null ? '' : exactPercent(value).replace('%', ''));
            onActivate();
          }}
          onBlur={() => setDraft(null)}
          onChangeText={type}
          style={styles.value}
        />
        {stepButton(1, 'Tambah', Plus)}
      </View>

      {/* Full width: beside the stepper the date would wrap on narrow phones. */}
      <View style={styles.previous}>
        <AppText size={12} color={Colors.textMuted}>
          {previous
            ? `Sebelumnya ${exactPercent(previous.value)} · ${periodLabel(previous.period_label)}`
            : 'Belum pernah diukur'}
        </AppText>
        {lower && (
          <AppText size={12} color={Colors.amberText} accessibilityLiveRegion="polite">
            Lebih rendah dari nilai sebelumnya ({exactPercent(previous.value)})
          </AppText>
        )}
      </View>

      {active && !disabled && (
        <View style={styles.quick}>
          <View style={styles.chips}>
            {previous && (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: value === previous.value }}
                onPress={() => set(previous.value)}
                style={[styles.chip, value === previous.value && styles.chipSelected]}>
                <AppText weight="bold">Sama ({exactPercent(previous.value)})</AppText>
              </Pressable>
            )}
            {QUICK_VALUES.map((quick) => (
              <Pressable
                key={quick}
                accessibilityRole="button"
                accessibilityState={{ selected: value === quick }}
                onPress={() => set(quick)}
                style={[styles.chip, value === quick && styles.chipSelected]}>
                <AppText weight="bold">{quick}%</AppText>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => set(null)} style={[styles.chip, styles.clear]}>
              <AppText weight="bold" color={Colors.textMuted}>
                Kosongkan
              </AppText>
            </Pressable>
          </View>
          <AppText size={12} color={Colors.textMuted}>
            Kosong berarti belum diukur. 0% berarti sudah diukur dengan nilai nol.
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  active: { borderColor: Colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, paddingBottom: 6, paddingLeft: 14 },
  name: { flex: 1, minHeight: 44, justifyContent: 'center' },
  previous: { paddingHorizontal: 14, paddingBottom: 10, gap: 2 },
  step: {
    width: 44,
    height: 44,
    borderRadius: Radius.chip,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: Colors.subtle },
  disabled: { opacity: 0.4 },
  value: {
    width: 84,
    height: 44,
    padding: 0,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.text,
  },
  quick: { borderTopWidth: 1, borderTopColor: Colors.subtle, padding: 12, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minWidth: 54,
    minHeight: 44,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.chip,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  chipSelected: { borderColor: Colors.primary, backgroundColor: Colors.successBg },
  clear: { borderStyle: 'dashed' },
});
