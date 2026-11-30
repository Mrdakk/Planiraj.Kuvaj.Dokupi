import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { ChipRow } from '@/components/ui/ChipRow';
import { Field } from '@/components/ui/Field';
import { StepperRow } from '@/components/ui/Stepper';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { addDays, addMeal, deleteMeal, ensureMealPlanForDate } from '@/features/planner/service';
import { invalidateAfterMealChange } from '@/hooks/invalidate';
import { formatShortDay, todayISO } from '@/lib/dates';
import { usePreferences } from '@/store/preferences';
import type { Recipe } from '@/types';

/** Puts a recipe on one of the next seven days without leaving the recipe. */
export function AddToPlanSheet({ recipe, onClose }: { recipe: Recipe | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const today = todayISO();
  const days = useMemo(() => Array.from({ length: 7 }, (_, offset) => addDays(today, offset)), [today]);
  const [date, setDate] = useState(today);
  const [mealType, setMealType] = useState<MealType>('Ručak');
  const familyServings = usePreferences((state) => state.servings);
  const [servings, setServings] = useState(familyServings);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!recipe) return;
    setDate(today);
    setMealType(recipe.mealTypes[0] ?? 'Ručak');
    setServings(familyServings);
  }, [recipe, today, familyServings]);

  const confirm = async () => {
    if (!recipe || busy) return;
    setBusy(true);
    try {
      const plan = await ensureMealPlanForDate(date);
      const meal = await addMeal(plan.id, date, mealType, recipe.id, servings);
      await invalidateAfterMealChange(queryClient);
      onClose();
      showToast({
        message: `U planu: ${formatShortDay(date)} · ${mealType}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await deleteMeal(meal);
          await invalidateAfterMealChange(queryClient);
        },
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije dodato u plan.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppSheet
      visible={recipe !== null}
      onClose={onClose}
      title="Dodaj u plan"
      subtitle={recipe?.name}
      emoji={recipe ? getRecipeEmoji(recipe.name, recipe.emoji) : undefined}
      footer={<SheetFooter confirmLabel="Dodaj u plan" onConfirm={() => void confirm()} onCancel={onClose} loading={busy} />}
    >
      <Field label="Dan">
        <ChipRow
          items={days}
          selected={date}
          onSelect={(value) => value && setDate(value)}
          allowDeselect={false}
          padded={false}
          labelFor={(value) => (value === today ? 'Danas' : formatShortDay(value))}
        />
      </Field>
      <Field label="Obrok">
        <ChipRow
          items={mealTypes}
          selected={mealType}
          onSelect={(value) => value && setMealType(value as MealType)}
          allowDeselect={false}
          padded={false}
        />
      </Field>
      <StepperRow
        label="Porcije"
        value={String(servings)}
        onMinus={() => setServings((value) => Math.max(1, value - 1))}
        onPlus={() => setServings((value) => Math.min(30, value + 1))}
        minusDisabled={servings <= 1}
      />
    </AppSheet>
  );
}
