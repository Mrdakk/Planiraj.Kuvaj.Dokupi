import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, fonts, iconSize, radii, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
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
        <SkeletonList />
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
        {steps.map((_step, position) => (
          <View key={position} style={[styles.segment, position <= index && styles.segmentDone]} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {onIngredients ? (
          <>
            <View style={styles.kicker}>
              <Text style={styles.kickerText}>Pre nego što počneš</Text>
            </View>
            <Text style={styles.heading}>Pripremi sastojke</Text>
            <Text style={styles.servings}>{formatServings(view.servings)}</Text>
            <ListGroup style={styles.ingredients}>
              {view.ingredients.map((item) => {
                const ingredient = ingredients?.find((row) => row.id === item.ingredientId);
                return (
                  <ListRow
                    key={item.id}
                    emoji={getIngredientEmoji(item.name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
                    tint={categoryTint(ingredient?.category)}
                    title={item.name}
                    subtitle={item.notes ?? undefined}
                    trailing={formatAmount(item.quantity, item.unit)}
                    trailingColor={colors.text}
                  />
                );
              })}
            </ListGroup>
          </>
        ) : (
          <>
            <View style={styles.kicker}>
              <Text style={styles.kickerText}>
                Korak {index + 1} od {total}
              </Text>
            </View>
            <Text style={styles.step}>{steps[index]}</Text>
          </>
        )}
        <View style={styles.awake}>
          <Ionicons name="sunny-outline" size={iconSize.xs} color={colors.textMuted} />
          <Text style={styles.awakeText}>Ekran ostaje upaljen dok kuvaš.</Text>
        </View>
      </ScrollView>
      <View style={styles.buttons}>
        <Button
          title={onIngredients ? 'Zatvori' : 'Nazad'}
          variant="outline"
          onPress={() => (onIngredients ? router.back() : setIndex((value) => value - 1))}
          style={styles.back}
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
          style={styles.next}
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
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.track,
  },
  segmentDone: {
    backgroundColor: colors.primary,
  },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.xxl,
    gap: spacing.sm,
  },
  kicker: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
  },
  kickerText: {
    ...typography.bodySmallStrong,
    color: colors.primaryStrong,
  },
  heading: {
    ...typography.h1,
    color: colors.text,
  },
  servings: {
    ...typography.body,
    color: colors.textSecondary,
  },
  ingredients: {
    marginTop: spacing.sm,
  },
  /** Read from across the kitchen, so it is the one text outside the type scale. */
  step: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 42,
    color: colors.text,
  },
  awake: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  awakeText: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  back: {
    flex: 1,
    minHeight: 58,
  },
  next: {
    flex: 1.6,
    minHeight: 58,
  },
});
