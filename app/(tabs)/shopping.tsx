import { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BottomBar } from '@/components/ui/BottomBar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipWrap } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormScroll } from '@/components/ui/FormScroll';
import { noWebOutline } from '@/components/ui/Input';
import { useKeyboardInset } from '@/components/ui/KeyboardInset';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { SyncBadge } from '@/components/ui/SyncBadge';
import { useToast } from '@/components/ui/Toast';
import { categoryToStoreSection, isIngredientCategory } from '@/constants/categories';
import { getIngredientEmoji } from '@/constants/emojis';
import { sameIngredientKey } from '@/constants/ingredientEmojis';
import { guessIngredientCategory } from '@/constants/ingredientKnowledge';
import { colors, iconSize, layout, radii, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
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
import { sentenceCase } from '@/lib/sentenceCase';
import type { Ingredient, ShoppingItem } from '@/types';

/** Items this old are marked, so leftovers from an earlier shopping stand out. */
const OLD_ITEM_MS = 3 * 24 * 60 * 60 * 1000;

/** Quick add shows what it understood and "Dodaj" under the field, so they stay visible too. */
const QUICK_PREVIEW_HEIGHT = 170;

const STAVKE: [string, string, string] = ['stavka', 'stavke', 'stavki'];

export default function ShoppingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardInset();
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
        tint={categoryTint(item.category)}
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
        <ProgressBar value={inCart.length / total} tone="success" style={styles.progress} />
      ) : null}

      {isLoading ? (
        <SkeletonList />
      ) : (
        <FormScroll
          contentContainerStyle={styles.content}
          spaceBelow={layout.tabBarHeight + insets.bottom}
          revealBelow={QUICK_PREVIEW_HEIGHT}
        >
          {needs.length > 0 ? (
            <View style={styles.needs}>
              <View style={styles.needsHead}>
                <View style={styles.needsIcon}>
                  <Ionicons name="calendar" size={iconSize.sm} color={colors.onPrimary} />
                </View>
                <View style={styles.needsText}>
                  <Text style={styles.needsTitle}>
                    Za plan fali {plural(needs.length, ['stvar', 'stvari', 'stvari'])}
                  </Text>
                  <Text style={styles.needsHint}>Narednih 7 dana, umanjeno za kuhinju i listu. Dodir dodaje jednu.</Text>
                </View>
              </View>
              <ListGroup style={styles.needsList}>
                {needs.map((need) => (
                  <ListRow
                    key={need.key}
                    emoji={emojiFor(need.name, need.ingredientId, need.category)}
                    tint={categoryTint(need.category)}
                    title={displayIngredientName(need.name)}
                    subtitle={[need.presence ? 'Nema u kuhinji' : need.line.note, need.sources].filter(Boolean).join(' · ')}
                    trailing={need.presence ? undefined : formatAmount(need.line.quantity, need.line.unit)}
                    onPress={() => void addNeeds([need])}
                    accessibilityHint="Dodaje na listu"
                  />
                ))}
              </ListGroup>
              <Button
                title={needs.length > 1 ? 'Dodaj sve na listu' : 'Dodaj na listu'}
                onPress={() => void addNeeds(needs)}
                loading={busy}
              />
            </View>
          ) : null}

          <View style={styles.quickAdd}>
            <Ionicons name="add-circle" size={iconSize.lg} color={colors.primary} />
            <TextInput
              value={quickText}
              onChangeText={setQuickText}
              placeholder="Dodaj, npr. 2 kg brašno"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.primary}
              style={styles.quickInput}
              returnKeyType="done"
              onSubmitEditing={() => quick && void addManual(quick.name, quick.quantity, quick.unit)}
            />
          </View>
          {quick ? (
            <ListGroup style={styles.quickPreview}>
              <ListRow
                emoji={emojiFor(quick.name, null)}
                tint={categoryTint(guessIngredientCategory(quick.name))}
                title={quick.name}
                trailing={formatAmount(quick.quantity, quick.unit)}
              />
              <View style={styles.quickAction}>
                <Button
                  title="Dodaj"
                  onPress={() => void addManual(quick.name, quick.quantity, quick.unit)}
                  loading={busy}
                />
              </View>
            </ListGroup>
          ) : outOfStock.length > 0 ? (
            <View style={styles.suggestions}>
              <SectionTitle>Nestalo u kuhinji</SectionTitle>
              <ChipWrap>
                {outOfStock.map((entry) => {
                  const { ingredient } = entry;
                  return (
                    <Chip
                      key={ingredient.id}
                      emoji={getIngredientEmoji(ingredient.name, ingredient.category, ingredient.emoji, ingredient.emojiSource)}
                      label={sentenceCase(displayIngredientName(ingredient.name))}
                      accessibilityLabel={`Dodaj ${ingredient.name}`}
                      onPress={() => void restock(entry)}
                    />
                  );
                })}
              </ChipWrap>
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
              <SectionTitle inset>{section.section}</SectionTitle>
              <ListGroup style={styles.group}>{section.items.map(renderItem)}</ListGroup>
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
                <Ionicons name="cart" size={iconSize.sm} color={colors.successStrong} />
                <Text style={styles.cartText} numberOfLines={1}>
                  U korpi ({inCart.length}): {inCart.map((item) => displayIngredientName(item.name).toLowerCase()).join(', ')}
                </Text>
                <Ionicons
                  name={cartOpen ? 'chevron-up' : 'chevron-down'}
                  size={iconSize.sm}
                  color={colors.successStrong}
                />
              </Pressable>
              {cartOpen ? <ListGroup style={styles.group}>{inCart.map(renderItem)}</ListGroup> : null}
            </View>
          ) : null}
        </FormScroll>
      )}

      {inCart.length > 0 && keyboard === 0 ? (
        <BottomBar>
          <Button
            title={`Završi kupovinu (${inCart.length})`}
            icon="checkmark-done"
            onPress={() => void finishShopping()}
            loading={busy}
            style={styles.finish}
          />
        </BottomBar>
      ) : null}

      <ShoppingItemSheet
        item={editing}
        ingredient={editing?.ingredientId ? ingredientMap.get(editing.ingredientId) : undefined}
        onClose={() => setEditing(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  progress: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  content: {
    flexGrow: 1,
    paddingBottom: spacing.xxxl,
  },
  needs: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
  },
  needsHead: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  needsIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  needsText: {
    flex: 1,
    minWidth: 0,
  },
  needsTitle: {
    ...typography.h3,
    color: colors.text,
  },
  needsHint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  needsList: {
    borderColor: colors.primaryBorder,
  },
  quickAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    minHeight: layout.controlHeight,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  quickInput: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.sm,
    ...noWebOutline,
  },
  quickPreview: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  quickAction: {
    padding: spacing.md,
  },
  suggestions: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  group: {
    marginHorizontal: spacing.lg,
  },
  cartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    minHeight: layout.controlHeight,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.successSoft,
  },
  cartText: {
    ...typography.bodySmallStrong,
    color: colors.successStrong,
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  finish: {
    flex: 1,
  },
});
