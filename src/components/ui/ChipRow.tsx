import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { spacing } from '@/constants/theme';

interface ChipRowProps {
  items: readonly string[];
  selected: string | null;
  onSelect: (item: string | null) => void;
  allLabel?: string;
  allowDeselect?: boolean;
  /** Screen filters sit on the page; in a sheet or form the row bleeds over its padding. */
  padded?: boolean;
  labelFor?: (item: string) => string;
}

/** Pick one, in a single scrolling row. */
export function ChipRow({
  items,
  selected,
  onSelect,
  allLabel,
  allowDeselect,
  padded = true,
  labelFor,
}: ChipRowProps) {
  const canDeselect = allowDeselect ?? !allLabel;
  return (
    <View style={[styles.wrap, !padded && styles.bleed]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, padded && styles.padded]}
      >
        {allLabel ? <Chip label={allLabel} selected={selected === null} onPress={() => onSelect(null)} /> : null}
        {items.map((item) => {
          const active = selected === item;
          return (
            <Chip
              key={item}
              label={labelFor ? labelFor(item) : item}
              selected={active}
              onPress={() => onSelect(active && canDeselect ? null : item)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Any number on, wrapping to more lines. */
export function ChipToggleRow({
  items,
  selected,
  onToggle,
}: {
  items: readonly string[];
  selected: readonly string[];
  onToggle: (item: string) => void;
}) {
  return (
    <ChipWrap>
      {items.map((item) => (
        <Chip
          key={item}
          label={item}
          role="checkbox"
          selected={selected.includes(item)}
          onPress={() => onToggle(item)}
        />
      ))}
    </ChipWrap>
  );
}

export function ChipWrap({ children }: { children: React.ReactNode }) {
  return <View style={styles.chips}>{children}</View>;
}

const styles = StyleSheet.create({
  wrap: {
    flexGrow: 0,
    flexShrink: 0,
  },
  content: {
    gap: spacing.sm,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  bleed: {
    marginHorizontal: -spacing.lg,
  },
  padded: {
    paddingBottom: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
