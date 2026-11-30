import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow } from '@/components/ui/ListRow';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { SyncBadge } from '@/components/ui/SyncBadge';
import { useToast } from '@/components/ui/Toast';
import { categoryToStoreSection, isIngredientCategory } from '@/constants/categories';
import { getIngredientEmoji } from '@/constants/emojis';
import { sameIngredientKey } from '@/constants/ingredientEmojis';
import { guessIngredientCategory } from '@/constants/ingredientKnowledge';
import { colors, hit, layout, radii, spacing, typography } from '@/constants/theme';
import { isPresenceInStock, tracksPresence } from '@/features/pantry/presence';
import {
  buildShoppingNeeds,
  buyAmount,
  groupShoppingForStore,
  shoppingListText,
  type ShoppingNeed,
} from '@/features/shopping/needs';
import { purchaseCheckedItemsWithUndo } from '@/features/shopping/purchase';
import { parseQuickAdd } from '@/features/shopping/quickAdd';
import { addManualShoppingItem, applyAddToShopping, ensureMainShoppingList } from '@/features/shopping/service';
import { ShoppingItemSheet } from '@/features/shopping/ShoppingItemSheet';
import { invalidateAfterShoppingChange } from '@/hooks/invalidate';
import { useIngredients } from '@/hooks/useIngredients';
import { useHousehold } from '@/hooks/useHousehold';
import { useUpcomingMissing } from '@/hooks/useMissing';
import { usePantryItems } from '@/hooks/usePantryItems';
import { useRecipes } from '@/hooks/useRecipes';
import { useShoppingItems, useUpdateShoppingItem } from '@/hooks/useShoppingList';
import { formatShortDay } from '@/lib/dates';
import { formatAmount } from '@/lib/formatQuantity';
import { displayIngredientName } from '@/lib/ingredientNames';
import { plural } from '@/lib/plural';
import type { Ingredient, ShoppingItem } from '@/types';

/** Items this old are marked, so leftovers from an earlier shopping stand out. */
const OLD_ITEM_MS = 3 * 24 * 60 * 60 * 1000;

const STAVKE: [string, string, string] = ['stavka', 'stavke', 'stavki'];

export default function ShoppingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const { data: items, isLoading } = useShoppingItems();
  const { selfId, nameOf } = useHousehold();
  const { data: recipes } = useRecipes();
  const { data: ingredients } = useIngredients();
  const { data: pantryItems } = usePantryItems();
  const { data: upcoming } = useUpcomingMissing();
  const updateItem = useUpdateShoppingItem();

  const [quickText, setQuickText] = useState('');
  const [busy, setBusy] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [editing, setEditing] = useState<ShoppingItem | null>(null);

  const ingredientMap = useMemo(() => new Map(ingredients?.map((i) => [i.id, i]) ?? []), [ingredients]);
  const allItems = items ?? [];
  const needs = useMemo(
    () => buildShoppingNeeds(upcoming?.calculation.missing ?? [], upcoming?.meals ?? [], recipes ?? [], allItems, ingredients ?? []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [upcoming, recipes, items, ingredients]
  );
  const { sections, inCart } = useMemo(() => groupShoppingForStore(allItems), [items]); // eslint-disable-line react-hooks/exhaustive-deps

  const outOfStock = useMemo(() => {
    const onList = new Set(allItems.map((item) => item.ingredientId).filter(Boolean));
    const result: { ingredient: Ingredient; unit: ShoppingItem['unit'] }[] = [];
    for (const row of pantryItems ?? []) {
      const ingredient = ingredientMap.get(row.ingredientId);
      if (!ingredient || onList.has(ingredient.id)) continue;
      const empty = tracksPresence(ingredient) ? !isPresenceInStock(row.quantity) : row.quantity <= 0;
      if (empty && !result.some((entry) => entry.ingredient.id === ingredient.id)) {
        result.push({ ingredient, unit: row.unit });
      }
    }
    return result.slice(0, 8);
  }, [pantryItems, ingredientMap, items]); // eslint-disable-line react-hooks/exhaustive-deps

  const quick = parseQuickAdd(quickText);
  const total = allItems.length;

  const emojiFor = (name: string, ingredientId: string | null, category?: string) => {
    const ingredient = ingredientId ? ingredientMap.get(ingredientId) : undefined;
    return getIngredientEmoji(name, ingredient?.category ?? category, ingredient?.emoji, ingredient?.emojiSource);
  };

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      await invalidateAfterShoppingChange(queryClient);
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije uspelo. Pokušaj ponovo.' });
    } finally {
      setBusy(false);
    }
  };

  const addNeeds = (selection: ShoppingNeed[]) =>
    run(async () => {
      const target = await ensureMainShoppingList();
      await applyAddToShopping(target.id, selection.map((need) => need.line));
      showToast({ message: `Na listi: ${plural(selection.length, STAVKE)}` });
    });

  const addManual = (name: string, quantity: number, unit: ShoppingItem['unit']) =>
    run(async () => {
      const target = await ensureMainShoppingList();
      const known = ingredients?.find((ingredient) => sameIngredientKey(ingredient.name, name));
      const category = known?.category ?? guessIngredientCategory(name) ?? 'Ostalo';
      const section = isIngredientCategory(category) ? categoryToStoreSection(category) : 'Ostalo';
      if (known) {
        await applyAddToShopping(target.id, [
          { ingredientId: known.id, name: known.name, quantity, unit, category: section, sourceMealIds: [] },
        ]);
      } else {
        await addManualShoppingItem(target.id, name, quantity, unit, section);
      }
      setQuickText('');
    });

  const restock = ({ ingredient, unit }: { ingredient: Ingredient; unit: ShoppingItem['unit'] }) => {
    const base = unit === 'g' || unit === 'ml' ? 500 : 1;
    const buy = buyAmount(ingredient, base, unit);
    return addManual(displayIngredientName(ingredient.name), buy.quantity, buy.unit);
  };

  const shareList = () => {
    Share.share({ message: shoppingListText(allItems) }).catch(() =>
      showToast({ message: 'Lista nije poslata.' })
    );
  };

  const finishShopping = () =>
    run(async () => {
      const undo = await purchaseCheckedItemsWithUndo(allItems);
      setCartOpen(false);
      showToast({
        message: `${plural(inCart.length, STAVKE)} u kuhinji`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await undo();
          await invalidateAfterShoppingChange(queryClient);
        },
      });
    });

  const toggle = (item: ShoppingItem) =>
    updateItem.mutate({
      ...item,
      isChecked: !item.isChecked,
      checkedBy: item.isChecked ? null : selfId,
      updatedAt: new Date().toISOString(),
    });

  const subtitleFor = (item: ShoppingItem) => {
    const person = item.isChecked && item.checkedBy && item.checkedBy !== selfId ? nameOf(item.checkedBy) : null;
    const old = Date.now() - new Date(item.createdAt).getTime() > OLD_ITEM_MS;
    return [
      item.notes,
      old ? `od ${formatShortDay(item.createdAt.slice(0, 10))}` : null,
      person ? `u korpi: ${person}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  const renderItem = (item: ShoppingItem) => {
    const name = displayIngredientName(item.name);
    return (
      <ListRow
        key={item.id}
        emoji={emojiFor(name, item.ingredientId, item.category)}
        title={name}
        subtitle={subtitleFor(item) || undefined}
        trailing={formatAmount(item.quantity, item.unit)}
        onTrailingPress={() => setEditing(item)}
        onLongPress={() => setEditing(item)}
        showCheck
        checked={item.isChecked}
        onToggleCheck={() => toggle(item)}
        accessibilityHint="Dodir čekira. Dodir na količinu menja stavku."
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title="Kupovina"
        subtitle={total > 0 ? `${inCart.length} od ${total} u korpi` : 'Plan za narednih 7 dana'}
        accessory={<SyncBadge />}
        rightIcon={total > inCart.length ? 'share-social-outline' : undefined}
        rightLabel="Pošalji listu porukom"
        onRightPress={total > inCart.length ? shareList : undefined}
      />
      {total > 0 ? (
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(inCart.length / total) * 100}%` }]} />
        </View>
      ) : null}

      {isLoading ? (
        <SkeletonList />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, inCart.length > 0 && styles.contentWithBar]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {needs.length > 0 ? (
            <View style={styles.needs}>
              <Text style={styles.needsTitle}>
                Za plan fali {plural(needs.length, ['stvar', 'stvari', 'stvari'])}
              </Text>
              <Text style={styles.needsHint}>Narednih 7 dana, umanjeno za kuhinju i listu. Dodir dodaje jednu.</Text>
              {needs.map((need) => (
                <ListRow
                  key={need.key}
                  plain
                  emoji={emojiFor(need.name, need.ingredientId, need.category)}
                  title={displayIngredientName(need.name)}
                  subtitle={[need.presence ? 'Nema u kuhinji' : need.line.note, need.sources].filter(Boolean).join(' · ')}
                  trailing={need.presence ? undefined : formatAmount(need.line.quantity, need.line.unit)}
                  onPress={() => void addNeeds([need])}
                  accessibilityHint="Dodaje na listu"
                />
              ))}
              <Button
                title={needs.length > 1 ? 'Dodaj sve na listu' : 'Dodaj na listu'}
                onPress={() => void addNeeds(needs)}
                loading={busy}
                style={styles.needsButton}
              />
            </View>
          ) : null}

          <View style={styles.quickAdd}>
            <Ionicons name="add" size={22} color={colors.primary} />
            <TextInput
              value={quickText}
              onChangeText={setQuickText}
              placeholder="Dodaj, npr. 2 kg brašno"
              placeholderTextColor={colors.textMuted}
              style={styles.quickInput}
              returnKeyType="done"
              onSubmitEditing={() => quick && void addManual(quick.name, quick.quantity, quick.unit)}
            />
          </View>
          {quick ? (
            <View style={styles.quickPreview}>
              <ListRow
                emoji={emojiFor(quick.name, null)}
                title={quick.name}
                trailing={formatAmount(quick.quantity, quick.unit)}
                plain
              />
              <Button
                title="Dodaj"
                onPress={() => void addManual(quick.name, quick.quantity, quick.unit)}
                loading={busy}
                style={styles.quickButton}
              />
            </View>
          ) : outOfStock.length > 0 ? (
            <View style={styles.suggestions}>
              <Text style={styles.suggestionLabel}>Nestalo u kuhinji</Text>
              <View style={styles.chips}>
                {outOfStock.map((entry) => {
                  const { ingredient } = entry;
                  return (
                  <Pressable
                    key={ingredient.id}
                    onPress={() => void restock(entry)}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`Dodaj ${ingredient.name}`}
                  >
                    <Text style={styles.chipText}>
                      {getIngredientEmoji(ingredient.name, ingredient.category, ingredient.emoji, ingredient.emojiSource)}{' '}
                      {displayIngredientName(ingredient.name)}
                    </Text>
                  </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {total === 0 && needs.length === 0 ? (
            <EmptyState
              title="Lista je prazna"
              message="Kad dodaš obroke u plan, ovde se pojavi šta fali. Stavku možeš i da upišeš iznad."
              icon="cart-outline"
              actionTitle="Idi na Plan"
              onAction={() => router.navigate('/')}
            />
          ) : null}

          {sections.map((section) => (
            <View key={section.section}>
              <Text style={styles.sectionTitle}>{section.section}</Text>
              <View style={styles.group}>{section.items.map(renderItem)}</View>
            </View>
          ))}

          {inCart.length > 0 ? (
            <View>
              <Pressable
                onPress={() => setCartOpen((open) => !open)}
                style={({ pressed }) => [styles.cartHeader, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityState={{ expanded: cartOpen }}
              >
                <Ionicons name={cartOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
                <Text style={styles.cartText} numberOfLines={1}>
                  U korpi ({inCart.length}): {inCart.map((item) => displayIngredientName(item.name).toLowerCase()).join(', ')}
                </Text>
              </Pressable>
              {cartOpen ? <View style={styles.group}>{inCart.map(renderItem)}</View> : null}
            </View>
          ) : null}
        </ScrollView>
      )}

      {inCart.length > 0 ? (
        <View style={styles.bar}>
          <Button title={`Završi kupovinu (${inCart.length})`} onPress={() => void finishShopping()} loading={busy} />
        </View>
      ) : null}

      <ShoppingItemSheet
        item={editing}
        ingredient={editing?.ingredientId ? ingredientMap.get(editing.ingredientId) : undefined}
        onClose={() => setEditing(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  progress: {
    height: 5,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: 3,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  content: {
    paddingBottom: layout.fabClearance,
  },
  contentWithBar: {
    paddingBottom: layout.actionBarClearance + spacing.xl,
  },
  needs: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: '#EBCDB4',
    backgroundColor: colors.primarySoft,
    paddingTop: spacing.md,
    overflow: 'hidden',
  },
  needsTitle: {
    ...typography.h3,
    color: colors.text,
    paddingHorizontal: spacing.md,
  },
  needsHint: {
    ...typography.caption,
    color: colors.textSecondary,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  needsButton: {
    margin: spacing.md,
  },
  quickAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    minHeight: layout.controlHeight,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  quickInput: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  quickPreview: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingBottom: spacing.md,
  },
  quickButton: {
    marginHorizontal: spacing.md,
  },
  suggestions: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  suggestionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: hit.min - spacing.sm,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
  sectionTitle: {
    ...typography.overline,
    color: colors.success,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  group: {
    marginHorizontal: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  cartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    minHeight: hit.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.surfaceRaised,
  },
  cartText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
