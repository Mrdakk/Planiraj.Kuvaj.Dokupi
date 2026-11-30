import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { ChipRow } from '@/components/ui/ChipRow';
import { ListRow } from '@/components/ui/ListRow';
import { Stepper } from '@/components/ui/Stepper';
import { StockPill } from '@/components/ui/StockPill';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, hit, layout, radii, spacing, typography } from '@/constants/theme';
import { addMeal, deleteMeal, ensureMealPlanForDate } from '@/features/planner/service';
import { recipeHasMealType } from '@/features/recipes/classification';
import { recipeMatchesSearch } from '@/features/recipes/search';
import { invalidateAfterMealChange } from '@/hooks/invalidate';
import { useRecipeStock, useRecipes } from '@/hooks/useRecipes';
import { formatShortDay } from '@/lib/dates';
import { formatServings } from '@/lib/formatServings';
import { usePreferences } from '@/store/preferences';
import type { Meal, Recipe } from '@/types';

/**
 * Adds a meal in one tap: the day and meal type come from the empty slot, servings are
 * prefilled, and the recipes the kitchen covers best are on top.
 */
export function AddMealSheet({
  target,
  weekMeals,
  onClose,
}: {
  target: { date: string; mealType: MealType } | null;
  weekMeals: Meal[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const { data: recipes } = useRecipes();
  const stock = useRecipeStock();
  const [mealType, setMealType] = useState<MealType>('Ručak');
  const familyServings = usePreferences((state) => state.servings);
  const [servings, setServings] = useState(familyServings);
  const [search, setSearch] = useState('');
  const [noteMode, setNoteMode] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!target) return;
    setMealType(target.mealType);
    setServings(familyServings);
    setSearch('');
    setNote('');
    setNoteMode(false);
  }, [target, familyServings]);

  const planned = useMemo(
    () => new Set(weekMeals.map((meal) => meal.recipeId).filter((id): id is string => !!id)),
    [weekMeals]
  );

  const { suggested, others } = useMemo(() => {
    const all = (recipes ?? []).filter((recipe) => recipeMatchesSearch(recipe, search.trim().toLowerCase()));
    if (search.trim()) {
      return { suggested: [] as Recipe[], others: [...all].sort((a, b) => a.name.localeCompare(b.name)) };
    }
    const typed = all.filter((recipe) => recipeHasMealType(recipe, mealType));
    const top = [...typed]
      .filter((recipe) => !planned.has(recipe.id) && (stock.get(recipe.id)?.total ?? 0) > 0)
      .sort(
        (a, b) =>
          (stock.get(a.id)?.missingCount ?? 99) - (stock.get(b.id)?.missingCount ?? 99) ||
          Number(b.isFavorite) - Number(a.isFavorite)
      )
      .slice(0, 3);
    const topIds = new Set(top.map((recipe) => recipe.id));
    const rest = all
      .filter((recipe) => !topIds.has(recipe.id))
      .sort(
        (a, b) =>
          Number(recipeHasMealType(b, mealType)) - Number(recipeHasMealType(a, mealType)) ||
          a.name.localeCompare(b.name)
      );
    return { suggested: top, others: rest };
  }, [mealType, planned, recipes, search, stock]);

  const add = async (recipe: Recipe | null) => {
    if (!target || busy) return;
    const text = note.trim();
    if (!recipe && !text) return;
    setBusy(true);
    try {
      const plan = await ensureMealPlanForDate(target.date);
      const meal = await addMeal(plan.id, target.date, mealType, recipe?.id ?? null, servings, recipe ? undefined : text);
      await invalidateAfterMealChange(queryClient);
      onClose();
      showToast({
        message: `Dodato: ${recipe?.name ?? text} · ${formatShortDay(target.date)}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await deleteMeal(meal);
          await invalidateAfterMealChange(queryClient);
        },
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Obrok nije dodat.' });
    } finally {
      setBusy(false);
    }
  };

  const recipeRow = (recipe: Recipe) => {
    const recipeStock = stock.get(recipe.id);
    return (
      <ListRow
        key={recipe.id}
        emoji={getRecipeEmoji(recipe.name, recipe.emoji)}
        title={recipe.name}
        subtitle={recipe.prepTimeMinutes ? `${recipe.prepTimeMinutes} min` : formatServings(recipe.baseServings)}
        badge={recipeStock && recipeStock.total > 0 ? <StockPill missingCount={recipeStock.missingCount} /> : null}
        onPress={() => void add(recipe)}
        accessibilityHint="Dodaje u plan"
      />
    );
  };

  return (
    <AppSheet
      visible={target !== null}
      onClose={onClose}
      title={target ? `${mealType} · ${formatShortDay(target.date)}` : 'Dodaj obrok'}
      subtitle="Dodir na recept ga dodaje u plan."
      icon="add-circle-outline"
    >
      <ChipRow
        items={mealTypes}
        selected={mealType}
        onSelect={(value) => value && setMealType(value as MealType)}
        allowDeselect={false}
        padded={false}
      />
      <View style={styles.servings}>
        <Text style={styles.servingsLabel}>Porcije</Text>
        <Stepper
          label="Porcije"
          value={String(servings)}
          onMinus={() => setServings((value) => Math.max(1, value - 1))}
          onPlus={() => setServings((value) => Math.min(30, value + 1))}
          minusDisabled={servings <= 1}
        />
      </View>

      {noteMode ? (
        <View style={styles.note}>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="npr. Pica napolju, ostaci, kod bake"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.noteInput]}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => void add(null)}
          />
          <Button title="Dodaj belešku" onPress={() => void add(null)} loading={busy} disabled={!note.trim()} />
          <Text style={styles.hint}>Beleška ne menja kupovinu ni kuhinju.</Text>
        </View>
      ) : (
        <>
          <View style={styles.search}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Traži recept"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoCorrect={false}
            />
          </View>
          {suggested.length > 0 ? (
            <>
              <Text style={styles.groupLabel}>Iz onoga što imaš</Text>
              <View style={styles.group}>{suggested.map(recipeRow)}</View>
            </>
          ) : null}
          {others.length > 0 ? (
            <>
              <Text style={styles.groupLabel}>{suggested.length > 0 ? 'Ostali' : 'Recepti'}</Text>
              <View style={styles.group}>{others.map(recipeRow)}</View>
            </>
          ) : (
            <Text style={styles.hint}>
              {(recipes ?? []).length === 0 ? 'Još nemaš recepata. Dodaj ih na tabu Recepti.' : 'Nema recepta za ovu pretragu.'}
            </Text>
          )}
          <Pressable
            onPress={() => setNoteMode(true)}
            style={({ pressed }) => [styles.noteLink, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Ionicons name="create-outline" size={18} color={colors.primary} />
            <Text style={styles.noteLinkText}>Bez recepta, samo beleška</Text>
          </Pressable>
        </>
      )}
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  servingsLabel: {
    ...typography.h3,
    color: colors.text,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: layout.controlHeight,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  groupLabel: {
    ...typography.overline,
    color: colors.success,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  group: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  noteLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: hit.min,
    marginTop: spacing.md,
  },
  noteLinkText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
  note: {
    gap: spacing.md,
  },
  noteInput: {
    flex: 0,
    minHeight: layout.controlHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
});
