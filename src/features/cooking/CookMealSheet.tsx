import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { amountStep, Stepper } from '@/components/ui/Stepper';
import { useToast } from '@/components/ui/Toast';
import { Toggle } from '@/components/ui/Toggle';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import {
  buildConsumptionPreview,
  consumeMeal,
  unconsumeMeal,
  type ConsumptionPreviewItem,
} from '@/features/cooking/service';
import { invalidateAfterMealChange } from '@/hooks/invalidate';
import { formatAmount } from '@/lib/formatQuantity';
import { displayIngredientName } from '@/lib/ingredientNames';
import { sentenceCase } from '@/lib/sentenceCase';
import type { Ingredient, Meal, Recipe } from '@/types';

function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * One sheet that confirms what cooking takes from the kitchen: amounts with − / +,
 * and "still have" switches for items that are not counted (salt, spices).
 */
export function CookMealSheet({
  meal,
  recipe,
  ingredients,
  onClose,
  onCooked,
}: {
  meal: Meal | null;
  recipe: Pick<Recipe, 'id' | 'name' | 'baseServings'> | null;
  ingredients: Ingredient[];
  onClose: () => void;
  onCooked?: () => void;
}) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [items, setItems] = useState<ConsumptionPreviewItem[] | null>(null);
  const [stillHave, setStillHave] = useState<Map<string, boolean>>(new Map());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const visible = meal !== null && recipe !== null;
  const ingredientById = new Map(ingredients.map((item) => [item.id, item]));

  useEffect(() => {
    if (!meal || !recipe) {
      setItems(null);
      setError(null);
      return;
    }
    let active = true;
    const names = new Map(ingredients.map((item) => [item.id, item.name]));
    buildConsumptionPreview(meal, recipe.baseServings, names)
      .then((preview) => {
        if (!active) return;
        setItems(preview.items);
        setStillHave(new Map(preview.items.filter((item) => item.trackPresence).map((item) => [item.ingredientId, true])));
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Pokušaj ponovo.'));
    return () => {
      active = false;
    };
    // Recompute only when a different meal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal?.id, recipe?.id]);

  const counted = (items ?? []).filter((item) => !item.trackPresence);
  const presence = (items ?? []).filter((item) => item.trackPresence);

  const setAmount = (ingredientId: string, next: number) =>
    setItems((current) =>
      current?.map((item) =>
        item.ingredientId === ingredientId
          ? { ...item, willConsume: roundAmount(Math.min(Math.max(next, 0), item.available)) }
          : item
      ) ?? null
    );

  const confirm = async () => {
    if (!meal || !recipe || busy) return;
    setBusy(true);
    try {
      await consumeMeal({
        meal,
        recipeBaseServings: recipe.baseServings,
        overrides: new Map(counted.map((item) => [item.ingredientId, item.willConsume])),
        presenceStillHave: stillHave,
      });
      await invalidateAfterMealChange(queryClient, meal.id);
      const cooked = meal;
      onClose();
      onCooked?.();
      showToast({
        message: `Skuvano: ${recipe.name}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await unconsumeMeal({ ...cooked, isCooked: true });
          await invalidateAfterMealChange(queryClient, cooked.id);
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kuvanje nije uspelo. Pokušaj ponovo.');
    } finally {
      setBusy(false);
    }
  };

  const badge = (item: ConsumptionPreviewItem) => {
    const ingredient = ingredientById.get(item.ingredientId);
    const name = displayIngredientName(item.ingredientName);
    return (
      <EmojiBadge
        emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
        name={name}
        tint={categoryTint(ingredient?.category)}
      />
    );
  };

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      title={recipe ? `Skuvano: ${recipe.name}` : 'Skuvano'}
      subtitle="Ovoliko skidam iz kuhinje. Promeni ako je bilo drugačije."
      icon="checkmark-circle-outline"
      tone="success"
      footer={
        <SheetFooter
          confirmLabel="Potvrdi"
          onConfirm={() => void confirm()}
          onCancel={onClose}
          loading={busy}
          confirmDisabled={busy || items === null}
        />
      }
    >
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items !== null && items.length === 0 ? (
        <Text style={styles.empty}>Recept nema sastojaka, pa se iz kuhinje ništa ne skida.</Text>
      ) : null}
      {counted.map((item) => {
        const name = displayIngredientName(item.ingredientName);
        const hasStock = item.available > 0;
        const step = amountStep(item.unit, item.quantity);
        return (
          <View key={item.ingredientId} style={[styles.row, !hasStock && styles.muted]}>
            {badge(item)}
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={2}>
                {sentenceCase(name)}
              </Text>
              <Text style={styles.meta}>
                {hasStock
                  ? `u kuhinji ${formatAmount(item.available, item.unit)}`
                  : 'nije bilo u kuhinji'}
              </Text>
            </View>
            {hasStock ? (
              <Stepper
                label={name}
                value={formatAmount(item.willConsume, item.unit)}
                onMinus={() => setAmount(item.ingredientId, item.willConsume - step)}
                onPlus={() => setAmount(item.ingredientId, item.willConsume + step)}
                minusDisabled={item.willConsume <= 0}
                plusDisabled={item.willConsume >= item.available}
              />
            ) : null}
          </View>
        );
      })}
      {presence.length > 0 ? <SectionTitle style={styles.group}>Bez količine: još imaš?</SectionTitle> : null}
      {presence.map((item) => {
        const name = displayIngredientName(item.ingredientName);
        return (
          <View key={item.ingredientId} style={styles.row}>
            {badge(item)}
            <View style={styles.text}>
              <Text style={styles.name} numberOfLines={2}>
                {sentenceCase(name)}
              </Text>
              <Text style={styles.meta}>{stillHave.get(item.ingredientId) ? 'još imam' : 'potrošeno'}</Text>
            </View>
            <Toggle
              value={stillHave.get(item.ingredientId) ?? true}
              onValueChange={(value) =>
                setStillHave((current) => new Map(current).set(item.ingredientId, value))
              }
              label={`${name}: još imam`}
            />
          </View>
        );
      })}
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  muted: {
    opacity: 0.55,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  group: {
    marginTop: spacing.sm,
    paddingBottom: 0,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
  },
  error: {
    ...typography.bodySmall,
    color: colors.danger,
  },
});
