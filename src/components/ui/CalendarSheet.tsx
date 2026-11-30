import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { colors, hit, radii, spacing, typography } from '@/constants/theme';
import { formatMonth, formatPickedDay, monthGrid, parseISODate, todayISO } from '@/lib/dates';

const WEEKDAYS = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned'];

/** Month calendar in our own sheet; a tap on a day picks it and closes. */
export function CalendarSheet({
  visible,
  title,
  value,
  minimumDate,
  onSelect,
  onClear,
  onClose,
}: {
  visible: boolean;
  title: string;
  value: string | null;
  minimumDate?: string;
  onSelect: (iso: string) => void;
  /** Shows "Ukloni datum" when the date may stay empty. */
  onClear?: () => void;
  onClose: () => void;
}) {
  const today = todayISO();
  const [month, setMonth] = useState(() => startMonth(value ?? today));

  useEffect(() => {
    if (visible) setMonth(startMonth(value || today));
    // Only when the sheet opens: browsing months must not jump back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const move = (delta: number) =>
    setMonth(({ year, index }) => {
      const next = new Date(year, index + delta, 1, 12);
      return { year: next.getFullYear(), index: next.getMonth() };
    });

  const weeks = monthGrid(month.year, month.index);
  const firstDay = weeks[0].find((day) => day !== null) ?? '';
  const blocked = (day: string) => !!minimumDate && day < minimumDate;
  const pick = (day: string) => {
    onSelect(day);
    onClose();
  };

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={value ? formatPickedDay(value) : undefined}
      icon="calendar-outline"
      footer={
        <View style={styles.footer}>
          {onClear && value ? (
            <Button
              title="Ukloni datum"
              variant="outline"
              style={styles.footerButton}
              onPress={() => {
                onClear();
                onClose();
              }}
            />
          ) : null}
          <Button
            title="Danas"
            variant="secondary"
            style={styles.footerButton}
            disabled={blocked(today)}
            onPress={() => pick(today)}
          />
        </View>
      }
    >
      <View style={styles.monthRow}>
        <IconButton
          icon="chevron-back"
          label="Prethodni mesec"
          variant="soft"
          disabled={!!minimumDate && firstDay <= minimumDate}
          onPress={() => move(-1)}
        />
        <Text style={styles.month} accessibilityLiveRegion="polite">
          {formatMonth(month.year, month.index)}
        </Text>
        <IconButton icon="chevron-forward" label="Sledeći mesec" variant="soft" onPress={() => move(1)} />
      </View>
      <View>
        <View style={styles.week}>
          {WEEKDAYS.map((day) => (
            <View key={day} style={styles.cell}>
              <Text style={styles.weekday}>{day}</Text>
            </View>
          ))}
        </View>
        {weeks.map((week, row) => (
          <View key={row} style={styles.week}>
            {week.map((day, column) => {
              if (!day) return <View key={column} style={styles.cell} />;
              const selected = day === value;
              const disabled = blocked(day);
              return (
                <View key={column} style={styles.cell}>
                  <Pressable
                    onPress={() => pick(day)}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={formatPickedDay(day)}
                    accessibilityState={{ selected, disabled }}
                    style={({ pressed }) => [
                      styles.day,
                      day === today && styles.today,
                      pressed && styles.pressed,
                      selected && styles.selected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        day === today && styles.todayText,
                        disabled && styles.disabledText,
                        selected && styles.selectedText,
                      ]}
                    >
                      {Number(day.slice(8))}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </AppSheet>
  );
}

function startMonth(iso: string): { year: number; index: number } {
  const date = parseISODate(iso) ?? new Date();
  return { year: date.getFullYear(), index: date.getMonth() };
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  month: {
    ...typography.h3,
    color: colors.text,
  },
  week: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxs,
  },
  weekday: {
    ...typography.label,
    color: colors.textMuted,
    paddingBottom: spacing.xs,
  },
  day: {
    width: hit.min,
    height: hit.min,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: {
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  selected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    ...typography.body,
    color: colors.text,
  },
  todayText: {
    ...typography.bodyStrong,
    color: colors.primaryStrong,
  },
  disabledText: {
    color: colors.borderStrong,
  },
  selectedText: {
    ...typography.bodyStrong,
    color: colors.onPrimary,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  footerButton: {
    flex: 1,
  },
});
