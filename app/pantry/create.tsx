import { useEffect, useState } from 'react';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { categoryEmojis } from '@/constants/categoryEmojis';
import { colors, spacing } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { Field, FieldRow } from '@/components/ui/Field';
import { FormScroll } from '@/components/ui/FormScroll';
import { Input } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/SelectField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { addPantryItem, DuplicateKitchenItemError } from '@/features/pantry/service';
import { errorMessage } from '@/lib/errorMessage';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import type { Unit } from '@/constants/units';
import { UnitPicker } from '@/components/ui/UnitPicker';
import { parseStockQuantity } from '@/lib/formatQuantity';
import {
  ingredientCategories,
  isIngredientCategory,
  type IngredientCategory,
} from '@/constants/categories';
import { invalidateAfterPantryChange } from '@/hooks/invalidate';

const CATEGORY_OPTIONS = ingredientCategories.map((item) => ({
  value: item,
  label: item,
  emoji: categoryEmojis[item],
  tint: categoryTint(item),
}));

function categoryFromParam(value: string | string[] | undefined): IngredientCategory {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && isIngredientCategory(raw) ? raw : 'Ostalo';
}

const TRACK_OPTIONS = [
  { value: 'amount', label: 'Količinu' },
  { value: 'presence', label: 'Samo imam/nemam' },
] as const;

export default function CreatePantryItemScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ category?: string | string[] }>();
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<Unit>('kom');
  const [category, setCategory] = useState<IngredientCategory>(() =>
    categoryFromParam(params.category)
  );
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [trackPresence, setTrackPresence] = useState(false);
  const [inStock, setInStock] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    setCategory(categoryFromParam(params.category));
  }, [params.category]);

  const parsedQuantity = parseStockQuantity(quantity);
  const quantityError =
    !trackPresence && quantity.trim() && parsedQuantity === null
      ? 'Upiši količinu (0 ili više).'
      : undefined;
  const canSubmit = !!name.trim() && (trackPresence || parsedQuantity !== null) && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try {
      await addPantryItem({
        rawName: name.trim(),
        quantity: trackPresence ? 1 : parsedQuantity ?? 0,
        unit,
        category,
        expiresAt: expiresAt || undefined,
        notes: notes.trim(),
        trackPresence,
        inStock,
      });
      await invalidateAfterPantryChange(queryClient);
      router.back();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Dodaj namirnicu' }} />
      <FormScroll contentContainerStyle={styles.content}>
        <Input
          label="Naziv sastojka"
          value={name}
          onChangeText={setName}
          placeholder="npr. pileći file"
        />

        <SelectField label="Kategorija" value={category} onChange={setCategory} options={CATEGORY_OPTIONS} />

        <Field label="Pratim">
          <SegmentedControl
            options={TRACK_OPTIONS}
            value={trackPresence ? 'presence' : 'amount'}
            onChange={(value) => setTrackPresence(value === 'presence')}
          />
        </Field>

        {trackPresence ? (
          <ToggleRow label="Imam" value={inStock} onValueChange={setInStock} />
        ) : (
          <FieldRow>
            <View style={styles.half}>
              <Input
                label="Količina"
                value={quantity}
                onChangeText={setQuantity}
                placeholder="npr. 800"
                keyboardType="decimal-pad"
                error={quantityError}
              />
            </View>
            <View style={styles.half}>
              <UnitPicker value={unit} onChange={setUnit} />
            </View>
          </FieldRow>
        )}

        <DateField
          label="Rok trajanja"
          value={expiresAt}
          onChange={setExpiresAt}
          optional
          placeholder="Nije postavljen"
        />

        <Input
          label="Napomena"
          value={notes}
          onChangeText={setNotes}
          placeholder="npr. otvoreno, u frižideru"
          multiline
        />

        <Button
          title="Sačuvaj"
          onPress={handleSubmit}
          loading={loading}
          disabled={!canSubmit}
        />
      </FormScroll>
      <ConfirmSheet
        visible={error !== null}
        title={error instanceof DuplicateKitchenItemError ? 'Već postoji' : 'Nije sačuvano'}
        message={error !== null ? errorMessage(error, 'Namirnica nije sačuvana.') : ''}
        confirmLabel="U redu"
        variant="warning"
        hideCancel
        onConfirm={() => setError(null)}
        onCancel={() => setError(null)}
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
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  half: {
    flex: 1,
  },
});
