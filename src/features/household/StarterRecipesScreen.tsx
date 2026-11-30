import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CheckMark } from '@/components/ui/CheckMark';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { StepperRow } from '@/components/ui/Stepper';
import { colors, radii, spacing, typography } from '@/constants/theme';
import { recipeTint } from '@/constants/tints';
import { createRecipeWithIngredients } from '@/features/recipes/service';
import { DEFAULT_STARTERS, STARTER_RECIPES, starterToRecipeInput } from '@/features/recipes/starterRecipes';
import { plural } from '@/lib/plural';
import { usePreferences } from '@/store/preferences';

/** Right after a new family: pick home classics so planning can start at once. */
export function StarterRecipesScreen({ onDone }: { onDone: () => void }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(DEFAULT_STARTERS));
  const servings = usePreferences((state) => state.servings);
  const setServings = usePreferences((state) => state.setServings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (name: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const add = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      for (const starter of STARTER_RECIPES) {
        if (selected.has(starter.name)) await createRecipeWithIngredients(starterToRecipeInput(starter));
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recepti nisu dodati. Pokušaj ponovo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <StepperRow
            label="Koliko vas je za stolom?"
            value={String(servings)}
            onMinus={() => setServings(servings - 1)}
            onPlus={() => setServings(servings + 1)}
            minusDisabled={servings <= 1}
          />
        </Card>
        <Text style={styles.title}>Šta se kod vas kuva?</Text>
        <Text style={styles.subtitle}>
          Izaberi jela. Dodaćemo ih kao recepte sa sastojcima i koracima, a sve možeš da izmeniš.
        </Text>
        <View style={styles.grid}>
          {STARTER_RECIPES.map((starter) => {
            const on = selected.has(starter.name);
            return (
              <Pressable
                key={starter.name}
                onPress={() => toggle(starter.name)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => [styles.tile, on && styles.tileOn, pressed && styles.pressed]}
              >
                <View style={styles.tileTop}>
                  <EmojiBadge emoji={starter.emoji} tint={recipeTint(starter.mealTypes)} />
                  <CheckMark checked={on} size={26} />
                </View>
                <Text style={styles.name}>{starter.name}</Text>
              </Pressable>
            );
          })}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title={selected.size > 0 ? `Dodaj ${plural(selected.size, ['recept', 'recepta', 'recepata'])}` : 'Nastavi bez recepata'}
          onPress={() => (selected.size > 0 ? void add() : onDone())}
          loading={busy}
        />
        <Button title="Preskoči" variant="ghost" onPress={onDone} disabled={busy} />
      </View>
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
    gap: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginTop: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tileOn: {
    borderColor: colors.success,
    backgroundColor: colors.cookedSurface,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.7,
  },
  name: {
    ...typography.bodySmallStrong,
    color: colors.text,
  },
  error: {
    ...typography.bodySmall,
    color: colors.danger,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
