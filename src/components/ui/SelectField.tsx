import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { Chip } from '@/components/ui/Chip';
import { ChipWrap } from '@/components/ui/ChipRow';
import { Field, PickerButton } from '@/components/ui/Field';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  emoji?: string;
  tint?: string;
}

export interface SelectGroup<T extends string> {
  title: string;
  options: readonly SelectOption<T>[];
}

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  /** Sheet title; the field label when left out. */
  title?: string;
  style?: StyleProp<ViewStyle>;
  /** One column of rows. */
  options?: readonly SelectOption<T>[];
  /** Chips in titled groups, for short values such as units. */
  groups?: readonly SelectGroup<T>[];
}

/**
 * Pick one value in our own sheet. Replaces the system picker, which on Android is a grey
 * dialog that follows the phone's dark mode.
 */
export function SelectField<T extends string>({
  label,
  value,
  onChange,
  placeholder = 'Izaberi',
  title = label,
  style,
  options = [],
  groups = [],
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = [...options, ...groups.flatMap((group) => group.options)].find((option) => option.value === value);

  const choose = (next: T) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Field label={label} style={style}>
      <PickerButton
        label={label}
        value={selected?.label ?? null}
        placeholder={placeholder}
        leading={selected?.emoji ? <Text style={styles.fieldEmoji}>{selected.emoji}</Text> : undefined}
        onPress={() => setOpen(true)}
      />
      <AppSheet visible={open} onClose={() => setOpen(false)} title={title}>
        {groups.map((group) => (
          <View key={group.title}>
            <SectionTitle>{group.title}</SectionTitle>
            <ChipWrap>
              {group.options.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={option.value === value}
                  onPress={() => choose(option.value)}
                />
              ))}
            </ChipWrap>
          </View>
        ))}
        {options.length > 0 ? (
          <View>
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => choose(option.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed, active && styles.active]}
                >
                  {option.emoji ? (
                    <View style={[styles.tile, { backgroundColor: option.tint ?? colors.surfaceAlt }]}>
                      <Text style={styles.emoji}>{option.emoji}</Text>
                    </View>
                  ) : null}
                  <Text style={[styles.rowText, active && styles.activeText]}>{option.label}</Text>
                  {active ? <Ionicons name="checkmark" size={iconSize.md} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </AppSheet>
    </Field>
  );
}

const styles = StyleSheet.create({
  fieldEmoji: {
    ...typography.emojiSmall,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.rowHeight - spacing.sm,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.card,
  },
  pressed: {
    backgroundColor: colors.surfacePressed,
  },
  active: {
    backgroundColor: colors.primarySoft,
  },
  tile: {
    width: layout.listEmoji,
    height: layout.listEmoji,
    borderRadius: radii.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    ...typography.emojiSmall,
  },
  rowText: {
    ...typography.bodyStrong,
    color: colors.text,
    flex: 1,
  },
  activeText: {
    color: colors.primaryStrong,
  },
});
