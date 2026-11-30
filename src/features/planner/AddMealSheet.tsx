import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { ChipRow } from '@/components/ui/ChipRow';
import { Input } from '@/components/ui/Input';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SearchField } from '@/components/ui/SearchField';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { StepperRow } from '@/components/ui/Stepper';
import { StockPill } from '@/components/ui/StockPill';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, spacing, typography } from '@/constants/theme';
import { recipeTint } from '@/constants/tints';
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
        tint={recipeTint(recipe.mealTypes)}
        title={recipe.name}
        favorite={recipe.isFavorite}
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
      subtitle={noteMode ? 'Beleška ne menja kupovinu ni kuhinju.' : 'Dodir na recept ga dodaje u plan.'}
      icon={noteMode ? 'create-outline' : 'restaurant-outline'}
      header={
        <View style={styles.header}>
          <ChipRow
            items={mealTypes}
            selected={mealType}
            onSelect={(value) => value && setMealType(value as MealType)}
            allowDeselect={false}
            padded={false}
          />
          {noteMode ? null : (
            <>
              <StepperRow
                label="Porcije"
                value={String(servings)}
                onMinus={() => setServings((value) => Math.max(1, value - 1))}
                onPlus={() => setServings((value) => Math.min(30, value + 1))}
                minusDisabled={servings <= 1}
              />
              <SearchField value={search} onChangeText={setSearch} placeholder="Traži recept" />
            </>
          )}
        </View>
      }
    >
      {noteMode ? (
        <View style={styles.note}>
          <Input
            label="Beleška"
            value={note}
            onChangeText={setNote}
            placeholder="npr. Pica napolju, ostaci, kod bake"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => void add(null)}
          />
          <Button title="Dodaj belešku" onPress={() => void add(null)} loading={busy} disabled={!note.trim()} />
          <Button title="Ipak recept" variant="ghost" onPress={() => setNoteMode(false)} />
        </View>
      ) : (
        <>
          {suggested.length > 0 ? (
            <View>
              <SectionTitle>Iz onoga što imaš</SectionTitle>
              <ListGroup>{suggested.map(recipeRow)}</ListGroup>
            </View>
          ) : null}
          {others.length > 0 ? (
            <View>
              <SectionTitle>{suggested.length > 0 ? 'Ostali' : 'Recepti'}</SectionTitle>
              <ListGroup>{others.map(recipeRow)}</ListGroup>
            </View>
          ) : (
            <Text style={styles.hint}>
              {(recipes ?? []).length === 0 ? 'Još nemaš recepata. Dodaj ih na tabu Recepti.' : 'Nema recepta za ovu pretragu.'}
            </Text>
          )}
          <Button
            title="Bez recepta, samo beleška"
            icon="create-outline"
            variant="ghost"
            onPress={() => setNoteMode(true)}
          />
        </>
      )}
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md,
  },
  note: {
    gap: spacing.md,
  },
  hint: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});
