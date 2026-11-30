import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionMenuSheet, type MenuAction } from '@/components/ui/ActionMenuSheet';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { ChipRow } from '@/components/ui/ChipRow';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DateField } from '@/components/ui/DateField';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { Stepper } from '@/components/ui/Stepper';
import { useToast } from '@/components/ui/Toast';
import { mealTypes, type MealType } from '@/constants/categories';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, hit, layout, radii, spacing, typography } from '@/constants/theme';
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
            <Pressable
              onPress={() => setMenuOpen(true)}
              hitSlop={hit.slop}
              accessibilityRole="button"
              accessibilityLabel="Još radnji"
              style={styles.headerButton}
            >
              <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <EmojiBadge emoji={isNote ? '📝' : getRecipeEmoji(title, recipe?.emoji)} size={56} name={title} />
          <View style={styles.heroText}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>
              {formatShortDay(meal.date)} · {meal.mealType}
              {meal.isCooked ? ' · skuvano' : ''}
              {cookName ? ` · kuva ${cookName}` : ''}
            </Text>
          </View>
        </View>

        {isNote ? (
          <Text style={styles.body}>Beleška u planu. Ne menja kupovinu ni kuhinju.</Text>
        ) : !recipe ? (
          <Text style={styles.body}>Recept ovog obroka je obrisan. Obrok možeš da obrišeš iz menija ⋯.</Text>
        ) : (
          <>
            <View style={styles.servings}>
              <Text style={styles.servingsLabel}>Porcije</Text>
              {meal.isCooked ? (
                <Text style={styles.servingsValue}>{formatServings(meal.servings)}</Text>
              ) : (
                <Stepper
                  label="Porcije"
                  value={String(meal.servings)}
                  onMinus={() => void changeServings(meal.servings - 1)}
                  onPlus={() => void changeServings(meal.servings + 1)}
                  minusDisabled={meal.servings <= 1}
                />
              )}
            </View>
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
                <Text style={styles.sectionTitle}>Koraci</Text>
                <View style={styles.card}>
                  {cookView.steps.map((step, index) => (
                    <View key={index} style={styles.stepRow}>
                      <Text style={styles.stepNumber}>{index + 1}.</Text>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}
                </View>
                <Button
                  title="Kuvaj korak po korak"
                  variant="secondary"
                  onPress={() => router.push(`/meals/cook/${meal.id}`)}
                  style={styles.stepButton}
                />
              </View>
            ) : null}
            {cookView?.recipeNotes ? (
              <View>
                <Text style={styles.sectionTitle}>Napomena recepta</Text>
                <Text style={styles.body}>{cookView.recipeNotes}</Text>
              </View>
            ) : null}
            {cookView?.mealNotes ? (
              <View>
                <Text style={styles.sectionTitle}>Napomena</Text>
                <Text style={styles.body}>{cookView.mealNotes}</Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {recipe && !meal.isCooked ? (
        <View style={styles.bar}>
          <Button title="Skuvano" onPress={() => setCookOpen(true)} />
        </View>
      ) : null}

      <ActionMenuSheet visible={menuOpen} title={title} actions={actions} onClose={() => setMenuOpen(false)} />
      <ActionMenuSheet
        visible={cookPickerOpen}
        title="Ko kuva?"
        onClose={() => setCookPickerOpen(false)}
        actions={[
          ...members.map((member) => ({
            label: member.name,
            icon: (member.id === meal.cookMemberId ? 'checkmark-circle' : 'person-outline') as MenuAction['icon'],
            onPress: () => void setCook(member.id),
          })),
          { label: 'Nije određeno', icon: 'remove-circle-outline', onPress: () => void setCook(null) },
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
        <Text style={styles.label}>Obrok</Text>
        <ChipRow
          items={mealTypes}
          selected={targetType}
          onSelect={(value) => value && setTargetType(value as MealType)}
          allowDeselect={false}
          padded={false}
        />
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
  headerButton: {
    minWidth: hit.min,
    minHeight: hit.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.lg,
    paddingBottom: layout.actionBarClearance + spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroText: {
    flex: 1,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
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
  sectionTitle: {
    ...typography.overline,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  card: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stepNumber: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primary,
    width: layout.stepIndexWidth,
  },
  stepText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  stepButton: {
    marginTop: spacing.sm,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  label: {
    ...typography.label,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
