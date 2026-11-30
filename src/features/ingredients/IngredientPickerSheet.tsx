import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { AppSheet } from '@/components/ui/AppSheet';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SearchField } from '@/components/ui/SearchField';
import { colors, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import { getIngredientEmoji } from '@/constants/emojis';
import { displayIngredientName, ingredientMatchesSearch } from '@/lib/ingredientNames';
import type { Ingredient } from '@/types';

/** Search, pick an ingredient, confirm. Used for linking in recipes and merging in the kitchen. */
export function IngredientPickerSheet({
  visible,
  onClose,
  ingredients,
  excludeIds = [],
  title,
  subtitle,
  confirmLabel,
  confirmMessage,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  excludeIds?: string[];
  title: string;
  subtitle: string;
  confirmLabel: string;
  confirmMessage: (pickedName: string) => string;
  onConfirm: (picked: Ingredient) => void;
}) {
  const [search, setSearch] = useState('');
  const [pending, setPending] = useState<Ingredient | null>(null);

  const excluded = useMemo(() => new Set(excludeIds.filter(Boolean)), [excludeIds]);

  const options = useMemo(() => {
    return ingredients
      .filter((row) => !excluded.has(row.id))
      .filter((row) => ingredientMatchesSearch(row.name, search))
      .sort((a, b) =>
        displayIngredientName(a.name).localeCompare(displayIngredientName(b.name), 'sr', {
          sensitivity: 'base',
        })
      );
  }, [excluded, ingredients, search]);

  const close = () => {
    setSearch('');
    setPending(null);
    onClose();
  };

  return (
    <AppSheet
      visible={visible}
      onClose={close}
      title={title}
      subtitle={subtitle}
      icon="git-merge-outline"
      header={<SearchField value={search} onChangeText={setSearch} placeholder="Traži namirnicu" />}
    >
      {options.length === 0 ? (
        <Text style={styles.empty}>Nema namirnice za ovu pretragu.</Text>
      ) : (
        <ListGroup>
          {options.map((other) => {
            const otherName = displayIngredientName(other.name);
            return (
              <ListRow
                key={other.id}
                emoji={getIngredientEmoji(otherName, other.category, other.emoji, other.emojiSource)}
                tint={categoryTint(other.category)}
                title={otherName}
                subtitle={other.category}
                onPress={() => setPending(other)}
              />
            );
          })}
        </ListGroup>
      )}
      {/* Inside the picker, so one window never has to close for the other to open. */}
      <ConfirmSheet
        visible={pending !== null}
        title={title}
        message={pending ? confirmMessage(displayIngredientName(pending.name)) : ''}
        confirmLabel={confirmLabel}
        variant="warning"
        onConfirm={() => {
          if (!pending) return;
          const picked = pending;
          close();
          onConfirm(picked);
        }}
        onCancel={() => setPending(null)}
      />
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
