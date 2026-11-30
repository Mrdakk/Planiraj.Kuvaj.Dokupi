import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionMenuSheet, type MenuAction } from '@/components/ui/ActionMenuSheet';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { BottomBar } from '@/components/ui/BottomBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ChipRow } from '@/components/ui/ChipRow';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DateField } from '@/components/ui/DateField';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { HeroHeader } from '@/components/ui/HeroHeader';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { StepList } from '@/components/ui/StepList';
import { StepperRow } from '@/components/ui/Stepper';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, layout, mealColors, spacing, typography } from '@/constants/theme';
import { buildMealCookView } from '@/features/cooking/cookView';
import { CookMealSheet } from '@/features/cooking/CookMealSheet';
import { IngredientStockList, useIngredientStock } from '@/features/cooking/IngredientStockList';
import { unconsumeMeal } from '@/features/cooking/service';
import { canDeleteMeal, copyMeal, deleteMeal, isPastDay } from '@/features/planner/service';
import { invalidateAfterMealChange } from '@/hooks/invalidate';
import { useHousehold } from '@/hooks/useHousehold';
import { useIngredients } from '@/hooks/useIngredients';
import { useMeal } from '@/hooks/useMealPlans';
import { useRecipe } from '@/hooks/useRecipes';
import { nowISO } from '@/database/repository';
import { formatShortDay, todayISO } from '@/lib/dates';
import { formatServings } from '@/lib/formatServings';
import { mealRepository } from '@/services/repositories';

export default function MealDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const { data: meal, isLoading } = useMeal(id);
  const { data: recipe, isLoading: recipeLoading } = useRecipe(meal?.recipeId ?? '');
  const { data: ingredients } = useIngredients();
  const { data: stock } = useIngredientStock(meal?.recipeId, recipe?.baseServings ?? 1, meal?.servings ?? 1);

  const { members, nameOf } = useHousehold();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cookPickerOpen, setCookPickerOpen] = useState(false);
  const [cookOpen, setCookOpen] = useState(false);
  const [confirmUncook, setConfirmUncook] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [targetDate, setTargetDate] = useState('');
  const [targetType, setTargetType] = useState<MealType>('Ručak');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = () => invalidateAfterMealChange(queryClient, id);

  if (isLoading || (meal?.recipeId && recipeLoading)) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <SkeletonList rows={4} />
      </SafeAreaView>
    );
  }

  if (!meal) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <EmptyState
          title="Obrok nije pronađen"
          message="Možda je obrisan na drugom uređaju."
          actionTitle="Nazad"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const isNote = !meal.recipeId;
  const title = isNote ? meal.notes?.trim() || 'Beleška' : recipe?.name ?? 'Recept više ne postoji';
  const cookView = recipe ? buildMealCookView(meal, recipe, new Map((ingredients ?? []).map((i) => [i.id, i.name]))) : null;

  const changeServings = async (next: number) => {
    if (meal.isCooked || next < 1) return;
    await mealRepository.update({ ...meal, servings: next, updatedAt: nowISO() });
    await refresh();
  };

  const removeMeal = async () => {
    const removed = meal;
    await deleteMeal(removed);
    await refresh();
    router.back();
    showToast({
      message: `Obrisano: ${title}`,
      actionLabel: 'Poništi',
      onAction: async () => {
        await mealRepository.insert({ ...removed, updatedAt: nowISO() });
        await invalidateAfterMealChange(queryClient);
      },
    });
  };

  const openRepeat = () => {
    setTargetDate(isPastDay(meal.date) ? todayISO() : meal.date);
    setTargetType(meal.mealType);
    setRepeatOpen(true);
  };

  const confirmRepeat = async () => {
    if (!targetDate || busy) return;
    setBusy(true);
    try {
      const copy = await copyMeal(meal, targetDate, targetType);
      await refresh();
      setRepeatOpen(false);
      showToast({
        message: `Ponovljeno: ${formatShortDay(targetDate)} · ${targetType}`,
        actionLabel: 'Poništi',
        onAction: async () => {
          await deleteMeal(copy);
          await invalidateAfterMealChange(queryClient);
        },
      });
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije sačuvano.' });
    } finally {
      setBusy(false);
    }
  };

  const confirmUncookMeal = async () => {
    setBusy(true);
    try {
      await unconsumeMeal(meal);
      await refresh();
      setConfirmUncook(false);
      showToast({ message: 'Kuvanje poništeno, zalihe su vraćene' });
    } finally {
      setBusy(false);
    }
  };

  const setCook = async (memberId: string | null) => {
    await mealRepository.update({ ...meal, cookMemberId: memberId, updatedAt: nowISO() });
    await refresh();
    setCookPickerOpen(false);
  };
  const cookName = nameOf(meal.cookMemberId);

  const saveNote = async () => {
    const text = noteText.trim();
    if (!text) return;
    await mealRepository.update({ ...meal, notes: text, updatedAt: nowISO() });
    await refresh();
    setNoteOpen(false);
  };

  const actions: MenuAction[] = [
    isNote
      ? { label: 'Promeni tekst', icon: 'create-outline', onPress: () => { setNoteText(meal.notes ?? ''); setNoteOpen(true); } }
      : { label: 'Izmeni obrok', icon: 'create-outline', onPress: () => router.push(`/meals/edit/${meal.id}`) },
    { label: 'Ponovi na drugi dan', icon: 'copy-outline', onPress: openRepeat },
    { label: cookName ? `Kuva ${cookName} · promeni` : 'Ko kuva', icon: 'person-outline', onPress: () => setCookPickerOpen(true) },
    ...(recipe ? [{ label: 'Otvori recept', icon: 'book-outline' as const, onPress: () => router.push(`/recipes/${recipe.id}`) }] : []),
    ...(meal.isCooked ? [{ label: 'Poništi kuvanje', icon: 'arrow-undo-outline' as const, onPress: () => setConfirmUncook(true) }] : []),
    ...(canDeleteMeal(meal) ? [{ label: 'Obriši obrok', icon: 'trash-outline' as const, onPress: () => void removeMeal(), destructive: true }] : []),
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title,
          headerTitle: '',
          headerRight: () => (
            <IconButton icon="ellipsis-horizontal" label="Još radnji" onPress={() => setMenuOpen(true)} />
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HeroHeader
          emoji={isNote ? '📝' : getRecipeEmoji(title, recipe?.emoji)}
          tint={mealColors[meal.mealType].soft}
          title={title}
          facts={[
            { icon: 'calendar-outline', label: `${formatShortDay(meal.date)} · ${meal.mealType}` },
            ...(cookName ? [{ icon: 'person-outline' as const, label: `Kuva ${cookName}` }] : []),
            ...(meal.isCooked ? [{ icon: 'checkmark-circle' as const, label: 'Skuvano' }] : []),
          ]}
        />

        {isNote ? (
          <Text style={[styles.body, styles.center]}>Beleška u planu. Ne menja kupovinu ni kuhinju.</Text>
        ) : !recipe ? (
          <Text style={[styles.body, styles.center]}>Recept ovog obroka je obrisan. Obrok možeš da obrišeš iz menija ⋯.</Text>
        ) : (
          <>
            <Card>
              {meal.isCooked ? (
                <View style={styles.servings}>
                  <Text style={styles.servingsLabel}>Porcije</Text>
                  <Text style={styles.servingsValue}>{formatServings(meal.servings)}</Text>
                </View>
              ) : (
                <StepperRow
                  label="Porcije"
                  value={String(meal.servings)}
                  onMinus={() => void changeServings(meal.servings - 1)}
                  onPlus={() => void changeServings(meal.servings + 1)}
                  minusDisabled={meal.servings <= 1}
                />
              )}
            </Card>
            {cookView && cookView.ingredients.length > 0 ? (
              <IngredientStockList
                lines={cookView.ingredients}
                stock={stock}
                ingredients={ingredients ?? []}
                hideStatus={meal.isCooked}
              />
            ) : null}
            {cookView && cookView.steps.length > 0 ? (
              <View>
                <SectionTitle>Koraci</SectionTitle>
                <StepList steps={cookView.steps} />
                <Button
                  title="Kuvaj korak po korak"
                  icon="play"
                  variant="secondary"
                  onPress={() => router.push(`/meals/cook/${meal.id}`)}
                  style={styles.stepButton}
                />
              </View>
            ) : null}
            {cookView?.recipeNotes ? (
              <View>
                <SectionTitle>Napomena recepta</SectionTitle>
                <Card>
                  <Text style={styles.body}>{cookView.recipeNotes}</Text>
                </Card>
              </View>
            ) : null}
            {cookView?.mealNotes ? (
              <View>
                <SectionTitle>Napomena</SectionTitle>
                <Card>
                  <Text style={styles.body}>{cookView.mealNotes}</Text>
                </Card>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {recipe && !meal.isCooked ? (
        <BottomBar>
          <Button title="Skuvano" icon="checkmark-circle-outline" onPress={() => setCookOpen(true)} style={styles.main} />
        </BottomBar>
      ) : null}

      <ActionMenuSheet visible={menuOpen} title={title} actions={actions} onClose={() => setMenuOpen(false)} />
      <ActionMenuSheet
        visible={cookPickerOpen}
        title="Ko kuva?"
        onClose={() => setCookPickerOpen(false)}
        actions={[
          ...members.map((member) => ({
            label: member.name,
            icon: 'person-outline' as const,
            selected: member.id === meal.cookMemberId,
            onPress: () => void setCook(member.id),
          })),
          { label: 'Nije određeno', icon: 'remove-circle-outline', selected: !meal.cookMemberId, onPress: () => void setCook(null) },
        ]}
      />
      <CookMealSheet
        meal={cookOpen ? meal : null}
        recipe={cookOpen && recipe ? recipe : null}
        ingredients={ingredients ?? []}
        onClose={() => setCookOpen(false)}
      />
      <AppSheet
        visible={repeatOpen}
        onClose={() => setRepeatOpen(false)}
        title="Ponovi na drugi dan"
        subtitle="Ovaj obrok ostaje gde jeste. Kopija ide na izabrani dan."
        icon="copy-outline"
        footer={
          <SheetFooter
            confirmLabel="Ponovi"
            onConfirm={() => void confirmRepeat()}
            onCancel={() => setRepeatOpen(false)}
            loading={busy}
            confirmDisabled={!targetDate}
          />
        }
      >
        <DateField label="Datum" value={targetDate} onChange={(next) => next && setTargetDate(next)} minimumDate={todayISO()} />
        <Field label="Obrok">
          <ChipRow
            items={mealTypes}
            selected={targetType}
            onSelect={(value) => value && setTargetType(value as MealType)}
            allowDeselect={false}
            padded={false}
          />
        </Field>
      </AppSheet>
      <AppSheet
        visible={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Promeni belešku"
        icon="create-outline"
        footer={<SheetFooter confirmLabel="Sačuvaj" onConfirm={() => void saveNote()} onCancel={() => setNoteOpen(false)} confirmDisabled={!noteText.trim()} />}
      >
        <Input label="Tekst" value={noteText} onChangeText={setNoteText} placeholder="npr. Pica napolju" />
      </AppSheet>
      <ConfirmSheet
        visible={confirmUncook}
        title="Poništi kuvanje"
        message="Zalihe se vraćaju u kuhinju. Obrok više nije označen kao skuvan."
        confirmLabel="Poništi"
        variant="warning"
        loading={busy}
        onConfirm={() => void confirmUncookMeal()}
        onCancel={() => setConfirmUncook(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: layout.actionBarClearance,
    gap: spacing.xl,
  },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  servingsLabel: {
    ...typography.h3,
    color: colors.text,
  },
  servingsValue: {
    ...typography.body,
    color: colors.textSecondary,
  },
  stepButton: {
    marginTop: spacing.md,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  center: {
    textAlign: 'center',
  },
  main: {
    flex: 1,
  },
});
