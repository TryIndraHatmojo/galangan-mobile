import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const BADGE = {
  amber: { bg: Colors.amberBg, text: Colors.amberText },
  success: { bg: Colors.successBg, text: Colors.successText },
  danger: { bg: Colors.dangerBg, text: Colors.dangerText },
  neutral: { bg: Colors.subtle, text: Colors.textMuted },
  navy: { bg: Colors.navy700, text: Colors.mint },
};

export function Badge({ label, tone }: { label: string; tone: keyof typeof BADGE }) {
  return (
    <View style={[styles.badge, { backgroundColor: BADGE[tone].bg }]}>
      <AppText size={12} weight="bold" color={BADGE[tone].text}>
        {label}
      </AppText>
    </View>
  );
}

type ProgressBarProps = {
  value: number | null;
  /** Optional plan position, drawn as a vertical marker. */
  marker?: number | null;
  height?: number;
  color?: string;
  track?: string;
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function ProgressBar({ value, marker, height = 6, color = Colors.primary, track = Colors.subtle }: ProgressBarProps) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value ?? 0) }}
      style={{ height, borderRadius: height, backgroundColor: track }}>
      <View
        style={{ width: `${clamp(value ?? 0)}%`, height, borderRadius: height, backgroundColor: color }}
      />
      {marker != null && (
        <View style={[styles.marker, { left: `${clamp(marker)}%`, height: height + 10 }]} />
      )}
    </View>
  );
}

type StatProps = {
  label: string;
  value: string;
  color?: string;
  labelColor?: string;
  size?: number;
};

export function Stat({ label, value, color = Colors.text, labelColor = Colors.textMuted, size = 16 }: StatProps) {
  return (
    <View style={styles.stat}>
      <AppText size={12} color={labelColor}>
        {label}
      </AppText>
      <AppText size={size} weight="bold" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
}

type SegmentedControlProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.segmentSelected]}>
            <AppText weight={selected ? 'bold' : 'semibold'} color={selected ? Colors.text : Colors.textMuted}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

type ScreenHeaderProps = {
  title: string;
  titleSize?: number;
  eyebrow?: string;
  /** Breadcrumb above the title, in sentence case. */
  overline?: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  children?: ReactNode;
};

/** White header with an optional back button; handles the top safe area. */
export function ScreenHeader({
  title,
  titleSize = 20,
  eyebrow,
  overline,
  subtitle,
  back,
  right,
  children,
}: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <View style={styles.headerRow}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={8}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.back}>
            <ChevronLeft size={26} color={Colors.text} />
          </Pressable>
        )}
        <View style={styles.headerText}>
          {eyebrow && (
            <AppText size={12} weight="semibold" color={Colors.textMuted} style={styles.eyebrow}>
              {eyebrow}
            </AppText>
          )}
          {overline && (
            <AppText size={12} weight="semibold" color={Colors.textMuted}>
              {overline}
            </AppText>
          )}
          <AppText size={titleSize} weight="bold" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle && (
            <AppText size={13} color={Colors.textMuted}>
              {subtitle}
            </AppText>
          )}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.state}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

export function Message({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  return (
    <View style={styles.state}>
      <AppText size={16} weight="bold" style={styles.center}>
        {title}
      </AppText>
      {detail && (
        <AppText color={Colors.textMuted} style={styles.center}>
          {detail}
        </AppText>
      )}
      {onRetry && <Button title="Coba lagi" variant="outline" onPress={onRetry} />}
    </View>
  );
}

/** Loading or error placeholder for a query that has no data yet. */
export function QueryState({ error, onRetry }: { error: Error | null; onRetry: () => void }) {
  return error ? <Message title="Gagal memuat data" detail={error.message} onRetry={onRetry} /> : <Loading />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
  },
  badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  marker: { position: 'absolute', top: -5, width: 3, marginLeft: -2, borderRadius: 2, backgroundColor: Colors.target },
  stat: { flex: 1, gap: 2 },
  segmented: { flexDirection: 'row', backgroundColor: Colors.subtle, borderRadius: Radius.control, padding: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.chip },
  segmentSelected: { backgroundColor: Colors.surface },
  header: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1 },
  eyebrow: { letterSpacing: 0.6, textTransform: 'uppercase' },
  back: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -4 },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  center: { textAlign: 'center' },
});
