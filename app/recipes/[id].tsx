import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionMenuSheet } from '@/components/ui/ActionMenuSheet';
import { BottomBar } from '@/components/ui/BottomBar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { EmptyState } from '@/components/ui/EmptyState';
import { HeroHeader, type HeroFact } from '@/components/ui/HeroHeader';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { StepList } from '@/components/ui/StepList';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, layout, spacing, typography } from '@/constants/theme';
import { recipeTint } from '@/constants/tints';
import { IngredientStockList, useIngredientStock } from '@/features/cooking/IngredientStockList';
import { AddToPlanSheet } from '@/features/planner/AddToPlanSheet';
import { recipeDeletionImpact } from '@/features/recipes/deleteRecipe';
import { useIngredients } from '@/hooks/useIngredients';
import { useDeleteRecipe, useRecipe, useRecipeStock, useToggleFavorite } from '@/hooks/useRecipes';
import { formatServings } from '@/lib/formatServings';
import { displayIngredientName } from '@/lib/ingredientNames';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: recipe, isLoading } = useRecipe(id);
  const { data: ingredients } = useIngredients();
  const { data: stock } = useIngredientStock(id, recipe?.baseServings ?? 1, recipe?.baseServings ?? 1);
  const stockSummary = useRecipeStock().get(id);
  const deleteRecipe = useDeleteRecipe();
  const toggleFavorite = useToggleFavorite();
  const [menuOpen, setMenuOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [deletePrompt, setDeletePrompt] = useState<
    { kind: 'confirm'; message: string } | { kind: 'error'; message: string } | null
  >(null);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <SkeletonList rows={4} />
      </SafeAreaView>
    );
  }

  if (!recipe) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <EmptyState title="Recept nije pronađen" message="Možda je obrisan." actionTitle="Nazad" onAction={() => router.back()} />
      </SafeAreaView>
    );
  }

  const askDelete = async () => {
    const impact = await recipeDeletionImpact(id);
    if (impact.upcoming > 0) {
      setDeletePrompt({
        kind: 'error',
        message:
          impact.upcoming === 1
            ? 'Recept je u planu za jedan obrok. Prvo ga ukloni iz plana, pa obriši recept.'
            : `Recept je u planu za ${impact.upcoming} obroka. Prvo ih ukloni iz plana, pa obriši recept.`,
      });
      return;
    }
    setDeletePrompt({
      kind: 'confirm',
      message:
        impact.past > 0
          ? 'Recept i njegovi prošli obroci nestaju iz istorije. Ovo se ne može opozvati.'
          : 'Recept se briše. Ovo se ne može opozvati.',
    });
  };

  const confirmDelete = () =>
    deleteRecipe.mutate(id, {
      onSuccess: () => {
        setDeletePrompt(null);
        router.back();
      },
      onError: (err) =>
        setDeletePrompt({ kind: 'error', message: err instanceof Error ? err.message : 'Pokušaj ponovo.' }),
    });

  const facts: HeroFact[] = [
    ...(recipe.prepTimeMinutes ? [{ icon: 'time-outline' as const, label: `${recipe.prepTimeMinutes} min` }] : []),
    { icon: 'people-outline', label: formatServings(recipe.baseServings) },
    ...(recipe.mealTypes.length > 0
      ? [{ icon: 'calendar-outline' as const, label: recipe.mealTypes.join(', ') }]
      : []),
    ...(recipe.dishType ? [{ icon: 'restaurant-outline' as const, label: recipe.dishType }] : []),
  ];

  const lines = recipe.ingredients.map((item) => ({
    id: item.id,
    ingredientId: item.ingredientId,
    name: item.ingredientName || ingredients?.find((row) => row.id === item.ingredientId)?.name || '',
    quantity: item.quantity,
    unit: item.unit,
    notes: item.notes,
    optional: item.optional,
  }));

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: recipe.name,
          headerTitle: '',
          headerRight: () => (
            <View style={styles.headerActions}>
              <IconButton
                icon={recipe.isFavorite ? 'heart' : 'heart-outline'}
                label={recipe.isFavorite ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
                color={colors.primary}
                onPress={() => toggleFavorite.mutate(recipe)}
              />
              <IconButton icon="ellipsis-horizontal" label="Još radnji" onPress={() => setMenuOpen(true)} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <HeroHeader
          emoji={getRecipeEmoji(recipe.name, recipe.emoji)}
          tint={recipeTint(recipe.mealTypes)}
          title={recipe.name}
          subtitle={recipe.description ?? undefined}
          facts={facts}
        />

        {stockSummary && stockSummary.total > 0 ? (
          <Card style={styles.have}>
            <Text style={styles.haveTitle}>
              {stockSummary.missingCount === 0
                ? 'Imaš sve sastojke'
                : `Imaš ${stockSummary.total - stockSummary.missingCount} od ${stockSummary.total} sastojaka`}
            </Text>
            {stockSummary.missingCount > 0 ? (
              <Text style={styles.haveText}>
                Fali: {stockSummary.missingNames.map((name) => displayIngredientName(name).toLowerCase()).join(', ')}
              </Text>
            ) : null}
            <ProgressBar
              tone="success"
              value={(stockSummary.total - stockSummary.missingCount) / stockSummary.total}
              style={styles.haveBar}
            />
          </Card>
        ) : null}

        {lines.length > 0 ? <IngredientStockList lines={lines} stock={stock} ingredients={ingredients ?? []} /> : null}

        {recipe.steps.length > 0 ? (
          <View>
            <SectionTitle>Koraci</SectionTitle>
            <StepList steps={recipe.steps} />
          </View>
        ) : null}
        {recipe.notes ? (
          <View>
            <SectionTitle>Napomena</SectionTitle>
            <Card>
              <Text style={styles.body}>{recipe.notes}</Text>
            </Card>
          </View>
        ) : null}
      </ScrollView>

      <BottomBar>
        <Button title="Dodaj u plan" icon="calendar-outline" onPress={() => setPlanOpen(true)} style={styles.main} />
      </BottomBar>

      <ActionMenuSheet
        visible={menuOpen}
        title={recipe.name}
        onClose={() => setMenuOpen(false)}
        actions={[
          { label: 'Uredi recept', icon: 'create-outline', onPress: () => router.push(`/recipes/edit/${recipe.id}`) },
          { label: 'Obriši recept', icon: 'trash-outline', onPress: () => void askDelete(), destructive: true },
        ]}
      />
      <AddToPlanSheet recipe={planOpen ? recipe : null} onClose={() => setPlanOpen(false)} />
      <ConfirmSheet
        visible={deletePrompt?.kind === 'confirm'}
        title="Obriši recept"
        message={deletePrompt?.message ?? ''}
        confirmLabel="Obriši"
        variant="danger"
        loading={deleteRecipe.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setDeletePrompt(null)}
      />
      <ConfirmSheet
        visible={deletePrompt?.kind === 'error'}
        title="Recept nije obrisan"
        message={deletePrompt?.message ?? ''}
        confirmLabel="U redu"
        variant="warning"
        hideCancel
        onConfirm={() => setDeletePrompt(null)}
        onCancel={() => setDeletePrompt(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: layout.actionBarClearance,
    gap: spacing.xl,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  have: {
    gap: spacing.xs,
  },
  haveTitle: {
    ...typography.h3,
    color: colors.text,
  },
  haveText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  haveBar: {
    marginTop: spacing.sm,
  },
  main: {
    flex: 1,
  },
});
