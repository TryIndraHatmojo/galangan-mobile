import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { axisLabel, percent, periodLabel } from '@/lib/format';
import type { Period } from '@/lib/types';

const HEIGHT = 150;
const PAD = 8;

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <AppText size={12} color={Colors.textMuted}>
        {label}
      </AppText>
    </View>
  );
}

/** Cumulative plan vs actual, one point per reporting period. */
export function SCurveChart({ history }: { history: Period[] }) {
  const [width, setWidth] = useState(0);

  const x = (index: number) =>
    history.length > 1 ? PAD + (index / (history.length - 1)) * (width - PAD * 2) : width / 2;
  const y = (value: number) => PAD + (1 - Math.min(100, Math.max(0, value)) / 100) * (HEIGHT - PAD * 2);

  const series = (key: 'target' | 'actual') =>
    history.flatMap((period, index) => {
      const value = period[key];
      return value === null ? [] : [{ x: x(index), y: y(value) }];
    });

  const plan = series('target');
  const actual = series('actual');
  const last = actual.at(-1);
  const toPoints = (points: { x: number; y: number }[]) => points.map((p) => `${p.x},${p.y}`).join(' ');

  const latest = history.findLast((period) => period.actual !== null);
  const ticks = [...new Set([0, Math.floor((history.length - 1) / 2), history.length - 1])];

  return (
    <View>
      <View style={styles.top}>
        <AppText size={16} weight="bold">
          Kurva S kumulatif
        </AppText>
        <View style={styles.legend}>
          <Legend color={Colors.planLine} label="Rencana" />
          <Legend color={Colors.primary} label="Realisasi" />
        </View>
      </View>

      <View
        accessible
        accessibilityLabel={
          latest
            ? `Kurva S. ${periodLabel(latest.label)}: realisasi ${percent(latest.actual)}, rencana ${percent(latest.target)}.`
            : 'Kurva S. Belum ada realisasi.'
        }
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.plot}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT}>
            {[0, 50, 100].map((value) => (
              <Line
                key={value}
                x1={PAD}
                x2={width - PAD}
                y1={y(value)}
                y2={y(value)}
                stroke={value === 0 ? Colors.border : Colors.subtle}
                strokeWidth={1}
              />
            ))}
            <Polyline
              points={toPoints(plan)}
              fill="none"
              stroke={Colors.planLine}
              strokeWidth={2.5}
              strokeDasharray="6 5"
            />
            <Polyline
              points={toPoints(actual)}
              fill="none"
              stroke={Colors.primary}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {last && <Circle cx={last.x} cy={last.y} r={4.5} fill={Colors.primary} />}
          </Svg>
        )}
      </View>

      <View style={styles.axis}>
        {ticks.map((index) => (
          <AppText key={index} size={11} color={Colors.textSubtle}>
            {history[index] ? axisLabel(history[index].label) : ''}
          </AppText>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  legend: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 3, borderRadius: 2 },
  plot: { height: HEIGHT, marginTop: 10 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
});
