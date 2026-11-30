import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { ChipRow } from '@/components/ui/ChipRow';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { FabButton } from '@/components/ui/FabButton';
import { ListRow } from '@/components/ui/ListRow';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { useToast } from '@/components/ui/Toast';
import { categoryToStoreSection, ingredientCategories, isIngredientCategory } from '@/constants/categories';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, hit, layout, radii, spacing, typography } from '@/constants/theme';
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
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Traži namirnicu"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
      </View>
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
          ListHeaderComponent={
            duplicate && !search && !category ? (
              <View style={styles.duplicate}>
                <Text style={styles.duplicateTitle}>Možda je ista namirnica</Text>
                <Text style={styles.duplicateText}>
                  {displayIngredientName(duplicate.absorb.name)} i {displayIngredientName(duplicate.keep.name)}
                </Text>
                <View style={styles.duplicateActions}>
                  <Button title="Spoji" onPress={() => setConfirmMerge(true)} style={styles.duplicateButton} />
                  <Button
                    title="Nije isto"
                    variant="secondary"
                    onPress={() => markDifferent(duplicate.key)}
                    style={styles.duplicateButton}
                  />
                </View>
              </View>
            ) : null
          }
          renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
          renderItem={({ item, index, section }) => {
            const ingredient = ingredientMap.get(item.ingredientId);
            const name = displayIngredientName(ingredient?.name ?? item.ingredientId);
            const presence = tracksPresence(ingredient);
            const gone = section.key === 'gone';
            const expiry = expiryLabel(item.expiresAt);
            return (
              <View
                style={[
                  styles.cell,
                  index === 0 && styles.cellFirst,
                  index === section.data.length - 1 && styles.cellLast,
                ]}
              >
                <ListRow
                  emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
                  title={name}
                  subtitle={gone ? undefined : expiry ?? (presence ? 'bez brojanja' : undefined)}
                  muted={gone}
                  trailing={!gone && !presence ? formatAmount(item.quantity, item.unit) : undefined}
                  trailingColor={colors.success}
                  onTrailingPress={() => setEditing(item)}
                  trailingNode={
                    gone ? (
                      <Pressable
                        onPress={() => void addToList(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Dodaj ${name} na listu`}
                        style={({ pressed }) => [styles.restock, pressed && styles.pressed]}
                      >
                        <Text style={styles.restockText}>+ Na listu</Text>
                      </Pressable>
                    ) : presence ? (
                      <Switch
                        value={isPresenceInStock(item.quantity)}
                        onValueChange={(value) =>
                          updatePantry.mutate({
                            ...item,
                            quantity: presenceQuantity(value),
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        trackColor={{ false: colors.border, true: colors.primary }}
                        thumbColor={colors.switchThumb}
                        accessibilityLabel={`${name}: imam`}
                      />
                    ) : undefined
                  }
                  onPress={() => router.push(`/pantry/${item.id}`)}
                />
              </View>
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
        title="+ Dodaj namirnicu"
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    minHeight: layout.controlHeight,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  list: {
    paddingBottom: layout.fabClearance + spacing.lg,
  },
  sectionTitle: {
    ...typography.overline,
    color: colors.success,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  cell: {
    marginHorizontal: spacing.lg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  cellFirst: {
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
  },
  cellLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radii.card,
    borderBottomRightRadius: radii.card,
  },
  duplicate: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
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
  restock: {
    minHeight: hit.min - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  restockText: {
    ...typography.label,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
});
