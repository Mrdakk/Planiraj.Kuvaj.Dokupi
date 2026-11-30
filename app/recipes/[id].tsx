import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionMenuSheet } from '@/components/ui/ActionMenuSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { getRecipeEmoji } from '@/constants/emojis';
import { colors, hit, layout, radii, spacing, typography } from '@/constants/theme';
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

  const facts = [
    recipe.prepTimeMinutes ? `${recipe.prepTimeMinutes} min` : null,
    formatServings(recipe.baseServings),
    ...recipe.mealTypes,
    recipe.dishType,
  ].filter((fact): fact is string => !!fact);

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
              <Pressable
                onPress={() => toggleFavorite.mutate(recipe)}
                hitSlop={hit.slop}
                accessibilityRole="button"
                accessibilityLabel={recipe.isFavorite ? 'Ukloni iz omiljenih' : 'Dodaj u omiljene'}
                style={styles.headerButton}
              >
                <Ionicons name={recipe.isFavorite ? 'heart' : 'heart-outline'} size={24} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => setMenuOpen(true)}
                hitSlop={hit.slop}
                accessibilityRole="button"
                accessibilityLabel="Još radnji"
                style={styles.headerButton}
              >
                <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <EmojiBadge emoji={getRecipeEmoji(recipe.name, recipe.emoji)} size={56} />
          <Text style={styles.title}>{recipe.name}</Text>
        </View>
        <View style={styles.facts}>
          {facts.map((fact) => (
            <View key={fact} style={styles.fact}>
              <Text style={styles.factText}>{fact}</Text>
            </View>
          ))}
        </View>
        {recipe.description ? <Text style={styles.body}>{recipe.description}</Text> : null}

        {stockSummary && stockSummary.total > 0 ? (
          <View style={styles.have}>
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
            <View style={styles.haveBar}>
              <View
                style={[
                  styles.haveFill,
                  { width: `${((stockSummary.total - stockSummary.missingCount) / stockSummary.total) * 100}%` },
                ]}
              />
            </View>
          </View>
        ) : null}

        {lines.length > 0 ? <IngredientStockList lines={lines} stock={stock} ingredients={ingredients ?? []} /> : null}

        {recipe.steps.length > 0 ? (
          <View>
            <Text style={styles.sectionTitle}>Koraci</Text>
            <View style={styles.card}>
              {recipe.steps.map((step, index) => (
                <View key={index} style={styles.stepRow}>
                  <Text style={styles.stepNumber}>{index + 1}.</Text>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
        {recipe.notes ? (
          <View>
            <Text style={styles.sectionTitle}>Napomena</Text>
            <Text style={styles.body}>{recipe.notes}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.bar}>
        <Button title="Dodaj u plan" onPress={() => setPlanOpen(true)} />
      </View>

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
  title: {
    ...typography.h1,
    color: colors.text,
    flex: 1,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: -spacing.sm,
  },
  fact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  factText: {
    ...typography.bodySmall,
    color: colors.text,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
  have: {
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  haveFill: {
    height: '100%',
    backgroundColor: colors.success,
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
