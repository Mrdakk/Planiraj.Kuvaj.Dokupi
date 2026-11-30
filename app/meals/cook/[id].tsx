import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { colors, spacing, typography } from '@/constants/theme';
import { buildMealCookView } from '@/features/cooking/cookView';
import { CookMealSheet } from '@/features/cooking/CookMealSheet';
import { useIngredients } from '@/hooks/useIngredients';
import { useMeal } from '@/hooks/useMealPlans';
import { useRecipe } from '@/hooks/useRecipes';
import { formatAmount } from '@/lib/formatQuantity';
import { formatServings } from '@/lib/formatServings';

/** One step at a time in large type, with the screen kept on while cooking. */
export default function CookModeScreen() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: meal } = useMeal(id);
  const { data: recipe } = useRecipe(meal?.recipeId ?? '');
  const { data: ingredients } = useIngredients();
  const [index, setIndex] = useState(-1);
  const [cookOpen, setCookOpen] = useState(false);

  if (!meal || !recipe) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <EmptyState title="Učitavanje" message="Recept se otvara." icon="restaurant-outline" />
      </SafeAreaView>
    );
  }

  const view = buildMealCookView(meal, recipe, new Map((ingredients ?? []).map((item) => [item.id, item.name])));
  const steps = view.steps;
  const total = steps.length;
  const onIngredients = index < 0;
  const isLast = index === total - 1;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: recipe.name }} />
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${((index + 1) / Math.max(total, 1)) * 100}%` }]} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {onIngredients ? (
          <>
            <Text style={styles.kicker}>Pre nego što počneš</Text>
            <Text style={styles.heading}>Pripremi sastojke: {formatServings(view.servings)}</Text>
            {view.ingredients.map((item) => (
              <Text key={item.id} style={styles.ingredient}>
                {formatAmount(item.quantity, item.unit)} {item.name}
              </Text>
            ))}
          </>
        ) : (
          <>
            <Text style={styles.kicker}>
              Korak {index + 1} od {total}
            </Text>
            <Text style={styles.step}>{steps[index]}</Text>
          </>
        )}
        <Text style={styles.awake}>Ekran ostaje upaljen dok kuvaš.</Text>
      </ScrollView>
      <View style={styles.buttons}>
        <Button
          title={onIngredients ? 'Zatvori' : 'Nazad'}
          variant="secondary"
          onPress={() => (onIngredients ? router.back() : setIndex((value) => value - 1))}
          style={styles.button}
        />
        <Button
          title={total === 0 || isLast ? (meal.isCooked ? 'Gotovo' : 'Skuvano') : onIngredients ? 'Počni' : 'Dalje'}
          onPress={() => {
            if (total === 0 || isLast) {
              if (meal.isCooked) router.back();
              else setCookOpen(true);
              return;
            }
            setIndex((value) => value + 1);
          }}
          style={styles.button}
        />
      </View>
      <CookMealSheet
        meal={cookOpen ? meal : null}
        recipe={cookOpen ? recipe : null}
        ingredients={ingredients ?? []}
        onClose={() => setCookOpen(false)}
        onCooked={() => router.back()}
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
    height: 5,
    backgroundColor: colors.surfaceRaised,
    marginHorizontal: spacing.lg,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  kicker: {
    ...typography.h3,
    color: colors.primary,
  },
  heading: {
    ...typography.h1,
    color: colors.text,
  },
  step: {
    fontFamily: typography.h1.fontFamily,
    fontSize: 28,
    lineHeight: 38,
    color: colors.text,
  },
  ingredient: {
    fontSize: 20,
    lineHeight: 28,
    fontFamily: typography.body.fontFamily,
    color: colors.text,
  },
  awake: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginTop: spacing.lg,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  button: {
    flex: 1,
    minHeight: 56,
  },
});
