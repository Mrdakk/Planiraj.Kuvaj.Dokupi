import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { amountStep, Stepper } from '@/components/ui/Stepper';
import { getIngredientEmoji } from '@/constants/emojis';
import { colors, spacing, typography } from '@/constants/theme';
import { pickKitchenCheck } from '@/features/pantry/kitchenCheck';
import { presenceQuantity, tracksPresence } from '@/features/pantry/presence';
import { useIngredients } from '@/hooks/useIngredients';
import { usePantryItems, useUpdatePantryItem } from '@/hooks/usePantryItems';
import { formatShortDay } from '@/lib/dates';
import { formatAmount } from '@/lib/formatQuantity';
import { displayIngredientName } from '@/lib/ingredientNames';
import type { PantryItem } from '@/types';

/** Ten quick questions, so "fali" matches what is really in the kitchen. */
export default function KitchenCheckScreen() {
  const router = useRouter();
  const { data: pantryItems } = usePantryItems();
  const { data: ingredients } = useIngredients();
  const update = useUpdatePantryItem();
  const ingredientMap = useMemo(() => new Map(ingredients?.map((i) => [i.id, i]) ?? []), [ingredients]);
  const [queue, setQueue] = useState<PantryItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [less, setLess] = useState<number | null>(null);

  // Picked once: answering changes the stock and would reshuffle the questions.
  useEffect(() => {
    if (queue || !pantryItems || !ingredients) return;
    setQueue(pickKitchenCheck(pantryItems, ingredientMap));
  }, [queue, pantryItems, ingredients, ingredientMap]);

  if (!queue) return <SafeAreaView style={styles.container} edges={['bottom']} />;

  const item = queue[index];
  if (!item) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Provera kuhinje' }} />
        <EmptyState
          title={queue.length > 0 ? 'Kuhinja je proverena' : 'Nema šta da se proveri'}
          message={queue.length > 0 ? 'Sad „fali“ odgovara onome što stvarno imaš.' : 'U kuhinji još nema namirnica.'}
          icon="checkmark-circle-outline"
          actionTitle="Nazad u kuhinju"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  const ingredient = ingredientMap.get(item.ingredientId);
  const name = displayIngredientName(ingredient?.name ?? 'Namirnica');
  const presence = tracksPresence(ingredient);
  const step = amountStep(item.unit, item.quantity);

  const answer = (quantity: number) => {
    update.mutate({ ...item, quantity, updatedAt: new Date().toISOString() });
    setLess(null);
    setIndex((value) => value + 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: `Provera ${index + 1} od ${queue.length}` }} />
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${(index / queue.length) * 100}%` }]} />
      </View>
      <View style={styles.content}>
        <EmojiBadge
          emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
          size={88}
          name={name}
        />
        <Text style={styles.title}>{name}</Text>
        <Text style={styles.meta}>
          {presence ? 'U aplikaciji: imam' : `U aplikaciji: ${formatAmount(item.quantity, item.unit)}`}
          {' · izmenjeno '}
          {formatShortDay(item.updatedAt.slice(0, 10))}
        </Text>
        {less !== null ? (
          <Stepper
            label="Ostalo"
            value={formatAmount(less, item.unit)}
            onMinus={() => setLess(Math.max(0, Math.round((less - step) * 1000) / 1000))}
            onPlus={() => setLess(Math.round((less + step) * 1000) / 1000)}
            minusDisabled={less <= 0}
          />
        ) : null}
      </View>
      <View style={styles.actions}>
        {less !== null ? (
          <>
            <Button title="Sačuvaj" onPress={() => answer(less)} />
            <Button title="Nazad" variant="ghost" onPress={() => setLess(null)} />
          </>
        ) : (
          <>
            <Button title="Imam, tačno je" onPress={() => answer(item.quantity)} />
            {presence ? null : (
              <Button
                title="Druga količina"
                variant="secondary"
                onPress={() => setLess(Math.round((item.quantity / 2) * 1000) / 1000)}
              />
            )}
            <Button title="Nema više" variant="secondary" onPress={() => answer(presence ? presenceQuantity(false) : 0)} />
          </>
        )}
      </View>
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
    marginHorizontal: spacing.lg,
    borderRadius: 3,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
  },
  meta: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actions: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
