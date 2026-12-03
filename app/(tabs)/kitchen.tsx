import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { FabButton } from '@/components/ui/FabButton';
import { ListCell } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SearchField } from '@/components/ui/SearchField';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { useToast } from '@/components/ui/Toast';
import { Toggle } from '@/components/ui/Toggle';
import { categoryToStoreSection, ingredientCategories, isIngredientCategory } from '@/constants/categories';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, layout, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import type { Unit } from '@/constants/units';
import { PantryQuantitySheet } from '@/features/pantry/PantryQuantitySheet';
import { isPresenceInStock, presenceQuantity, tracksPresence } from '@/features/pantry/presence';
import { expiryLabel } from '@/features/pantry/service';
import { sortPantryItemsByIngredientName } from '@/features/pantry/sort';
import { findLikelyDuplicates } from '@/features/ingredients/duplicates';
import { linkIngredients } from '@/features/ingredients/link';
import { buyAmount } from '@/features/shopping/needs';
import { applyAddToShopping, ensureMainShoppingList } from '@/features/shopping/service';
import { invalidateAfterPantryChange, invalidateAfterShoppingChange } from '@/hooks/invalidate';
import { useIngredients } from '@/hooks/useIngredients';
import { usePantryItems, useUpdatePantryItem } from '@/hooks/usePantryItems';
import { formatAmount } from '@/lib/formatQuantity';
import { displayIngredientName, ingredientMatchesSearch } from '@/lib/ingredientNames';
import { usePreferences } from '@/store/preferences';
import type { PantryItem } from '@/types';

/** A sensible amount to buy when an item ran out. */
function restockAmount(unit: Unit): { quantity: number; unit: Unit } {
  if (unit === 'g' || unit === 'ml') return { quantity: 500, unit };
  return { quantity: 1, unit };
}

export default function KitchenScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const { data: pantryItems, isLoading } = usePantryItems();
  const { data: ingredients } = useIngredients();
  const updatePantry = useUpdatePantryItem();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [editing, setEditing] = useState<PantryItem | null>(null);

  const ingredientMap = useMemo(() => new Map(ingredients?.map((i) => [i.id, i]) ?? []), [ingredients]);

  const sections = useMemo(() => {
    const term = search.trim().toLowerCase();
    const visible = (pantryItems ?? []).filter((item) => {
      const ingredient = ingredientMap.get(item.ingredientId);
      if (term && !(ingredient && ingredientMatchesSearch(ingredient.name, term))) return false;
      if (category && ingredient?.category !== category) return false;
      return true;
    });
    const sorted = sortPantryItemsByIngredientName(visible, (id) => displayIngredientName(ingredientMap.get(id)?.name));
    const isEmpty = (item: PantryItem) =>
      tracksPresence(ingredientMap.get(item.ingredientId)) ? !isPresenceInStock(item.quantity) : item.quantity <= 0;
    const have = sorted.filter((item) => !isEmpty(item));
    const gone = sorted.filter(isEmpty);
    return [
      { title: `Imam · ${have.length}`, key: 'have', data: have },
      { title: `Nestalo · ${gone.length}`, key: 'gone', data: gone },
    ].filter((section) => section.data.length > 0);
  }, [pantryItems, ingredientMap, search, category]);

  const addToList = async (item: PantryItem) => {
    const ingredient = ingredientMap.get(item.ingredientId);
    if (!ingredient) return;
    const list = await ensureMainShoppingList();
    const base = restockAmount(item.unit);
    const amount = buyAmount(ingredient, base.quantity, base.unit);
    await applyAddToShopping(
      list.id,
      [
        {
          ingredientId: ingredient.id,
          name: ingredient.name,
          quantity: amount.quantity,
          unit: amount.unit,
          category: isIngredientCategory(ingredient.category) ? categoryToStoreSection(ingredient.category) : 'Ostalo',
          sourceMealIds: [],
        },
      ]
    );
    await invalidateAfterShoppingChange(queryClient);
    showToast({ message: `Na listi: ${displayIngredientName(ingredient.name)}` });
  };

  const differentPairs = usePreferences((state) => state.differentPairs);
  const markDifferent = usePreferences((state) => state.markDifferent);
  const [confirmMerge, setConfirmMerge] = useState(false);
  const [merging, setMerging] = useState(false);
  const duplicate = useMemo(
    () => findLikelyDuplicates(ingredients ?? [], pantryItems ?? [], differentPairs)[0],
    [ingredients, pantryItems, differentPairs]
  );

  const merge = async () => {
    if (!duplicate || merging) return;
    setMerging(true);
    try {
      await linkIngredients(duplicate.absorb.id, duplicate.keep.id);
      await invalidateAfterPantryChange(queryClient);
      showToast({ message: `Spojeno u ${displayIngredientName(duplicate.keep.name)}` });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije spojeno. Pokušaj ponovo.' });
    } finally {
      setMerging(false);
      setConfirmMerge(false);
    }
  };

  const editingName = editing ? displayIngredientName(ingredientMap.get(editing.ingredientId)?.name) : '';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Kuhinja"
        rightIcon="checkmark-done-outline"
        rightLabel="Brza provera kuhinje"
        onRightPress={() => router.push('/pantry/check')}
      />
      <SearchField value={search} onChangeText={setSearch} placeholder="Traži namirnicu" style={styles.search} />
      <ChipRow items={ingredientCategories} selected={category} onSelect={setCategory} allLabel="Sve" />

      {isLoading ? (
        <SkeletonList />
      ) : sections.length > 0 ? (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            duplicate && !search && !category ? (
              <Card style={styles.duplicate}>
                <View>
                  <Text style={styles.duplicateTitle}>Možda je ista namirnica</Text>
                  <Text style={styles.duplicateText}>
                    {displayIngredientName(duplicate.absorb.name)} i {displayIngredientName(duplicate.keep.name)}
                  </Text>
                </View>
                <View style={styles.duplicateActions}>
                  <Button
                    title="Nije isto"
                    variant="outline"
                    onPress={() => markDifferent(duplicate.key)}
                    style={styles.duplicateButton}
                  />
                  <Button title="Spoji" onPress={() => setConfirmMerge(true)} style={styles.duplicateButton} />
                </View>
              </Card>
            ) : undefined
          }
          renderSectionHeader={({ section }) => <SectionTitle inset>{section.title}</SectionTitle>}
          renderItem={({ item, index, section }) => {
            const ingredient = ingredientMap.get(item.ingredientId);
            const name = displayIngredientName(ingredient?.name ?? item.ingredientId);
            const presence = tracksPresence(ingredient);
            const gone = section.key === 'gone';
            const expiry = expiryLabel(item.expiresAt);
            return (
              <ListCell first={index === 0} last={index === section.data.length - 1}>
                <ListRow
                  emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
                  tint={categoryTint(ingredient?.category)}
                  title={name}
                  subtitleTone={expiry ? 'warning' : 'muted'}
                  subtitle={gone ? undefined : expiry ?? (presence ? 'bez brojanja' : undefined)}
                  muted={gone}
                  trailing={!gone && !presence ? formatAmount(item.quantity, item.unit) : undefined}
                  trailingColor={colors.success}
                  onTrailingPress={() => setEditing(item)}
                  trailingNode={
                    gone ? (
                      <Chip
                        label="Na listu"
                        icon="add"
                        accessibilityLabel={`Dodaj ${name} na listu`}
                        onPress={() => void addToList(item)}
                      />
                    ) : presence ? (
                      <Toggle
                        value={isPresenceInStock(item.quantity)}
                        onValueChange={(value) =>
                          updatePantry.mutate({
                            ...item,
                            quantity: presenceQuantity(value),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        label={`${name}: imam`}
                      />
                    ) : undefined
                  }
                  onPress={() => router.push(`/pantry/${item.id}`)}
                />
              </ListCell>
            );
          }}
        />
      ) : (
        <EmptyState
          title={search || category ? 'Nema namirnice za ovu pretragu' : 'Kuhinja je prazna'}
          message="Namirnice stižu same kad završiš kupovinu, a možeš ih dodati i ručno."
          icon="basket-outline"
        />
      )}

      <FabButton
        title="Dodaj namirnicu"
        onPress={() =>
          router.push(category ? `/pantry/create?category=${encodeURIComponent(category)}` : '/pantry/create')
        }
      />
      <ConfirmSheet
        visible={confirmMerge && !!duplicate}
        title="Spoji duplikat"
        message={
          duplicate
            ? `${displayIngredientName(duplicate.absorb.name)} nestaje. Recepti i lista će koristiti ${displayIngredientName(duplicate.keep.name)}. Ovo se ne može opozvati.`
            : ''
        }
        confirmLabel="Spoji"
        variant="warning"
        loading={merging}
        onConfirm={() => void merge()}
        onCancel={() => setConfirmMerge(false)}
      />
      <PantryQuantitySheet item={editing} name={editingName} onClose={() => setEditing(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  search: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  list: {
    paddingBottom: layout.fabClearance,
  },
  duplicate: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  duplicateTitle: {
    ...typography.h3,
    color: colors.text,
  },
  duplicateText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  duplicateActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  duplicateButton: {
    flex: 1,
  },
});
