import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { colors, spacing } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, FieldRow } from '@/components/ui/Field';
import { FormScroll } from '@/components/ui/FormScroll';
import { HeroHeader } from '@/components/ui/HeroHeader';
import { IconButton } from '@/components/ui/IconButton';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { UnitPicker } from '@/components/ui/UnitPicker';
import { ActionMenuSheet } from '@/components/ui/ActionMenuSheet';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  usePantryItem,
  usePantryItems,
  useUpdatePantryItem,
  useDeletePantryItem,
} from '@/hooks/usePantryItems';
import { useIngredients, useUpdateIngredient } from '@/hooks/useIngredients';
import { gramsPerUnit } from '@/constants/ingredientKnowledge';
import { unitTypeMap, type Unit } from '@/constants/units';
import { formatEditableQuantity, parsePositiveQuantity, parseStockQuantity } from '@/lib/formatQuantity';
import { errorMessage } from '@/lib/errorMessage';
import { displayIngredientName } from '@/lib/ingredientNames';
import { sentenceCase } from '@/lib/sentenceCase';
import { getIngredientEmoji } from '@/constants/emojis';
import { useIngredientEmojiEditor } from '@/features/ingredients/IngredientEmojiSheet';
import { IngredientPickerSheet } from '@/features/ingredients/IngredientPickerSheet';
import { linkIngredients, linkableIngredients } from '@/features/ingredients/link';
import { isPresenceInStock, presenceQuantity, tracksPresence } from '@/features/pantry/presence';
import { invalidateAfterPantryChange } from '@/hooks/invalidate';
import type { Ingredient } from '@/types';

const TRACK_OPTIONS = [
  { value: 'amount', label: 'Količinu' },
  { value: 'presence', label: 'Samo imam/nemam' },
] as const;

export default function PantryItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: item, isLoading } = usePantryItem(id);
  const { data: pantryItems } = usePantryItems();
  const { data: ingredients } = useIngredients();
  const update = useUpdatePantryItem();
  const updateIngredient = useUpdateIngredient();
  const { editIngredientEmoji, ingredientEmojiSheet } = useIngredientEmojiEditor();
  const deleteItem = useDeletePantryItem();

  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<Unit>('kom');
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [trackPresence, setTrackPresence] = useState(false);
  const [inStock, setInStock] = useState(true);
  const [pieceGrams, setPieceGrams] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const ingredient = ingredients?.find((i) => i.id === item?.ingredientId);

  const otherIngredients = useMemo(() => {
    if (!item || !pantryItems || !ingredients) return [];
    return linkableIngredients(item, pantryItems, ingredients);
  }, [item, pantryItems, ingredients]);

  useEffect(() => {
    if (!item) return;
    setQuantity(formatEditableQuantity(item.quantity));
    setUnit(item.unit);
    setExpiresAt(item.expiresAt ?? null);
    setNotes(item.notes ?? '');
    setInStock(isPresenceInStock(item.quantity));
  }, [item?.id]);

  useEffect(() => {
    if (!ingredient) return;
    setTrackPresence(tracksPresence(ingredient));
    setPieceGrams(ingredient.pieceGrams ? formatEditableQuantity(ingredient.pieceGrams) : '');
  }, [ingredient?.id, ingredient?.trackPresence]);

  const parsedQuantity = parseStockQuantity(quantity);
  const quantityError =
    !trackPresence && parsedQuantity === null ? 'Upiši količinu (0 ili više).' : undefined;

  const handleUpdate = async () => {
    if (!item || quantityError || saving) return;
    const nextQuantity = trackPresence ? presenceQuantity(inStock) : parsedQuantity ?? 0;
    setSaving(true);
    try {
      await update.mutateAsync({
        ...item,
        quantity: nextQuantity,
        unit,
        expiresAt: expiresAt || null,
        notes: notes.trim() || null,
        updatedAt: new Date().toISOString(),
      });
      const nextPiece = parsePositiveQuantity(pieceGrams);
      if (
        ingredient &&
        (tracksPresence(ingredient) !== trackPresence || (ingredient.pieceGrams ?? null) !== nextPiece)
      ) {
        await updateIngredient.mutateAsync({
          ...ingredient,
          trackPresence,
          pieceGrams: nextPiece,
          updatedAt: new Date().toISOString(),
        });
      }
      router.back();
    } catch (err) {
      setError({ title: 'Nije sačuvano', message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => setConfirmDelete(true);

  const handleLink = async (absorb: Ingredient) => {
    if (!ingredient) return;
    try {
      await linkIngredients(absorb.id, ingredient.id);
      await invalidateAfterPantryChange(queryClient);
    } catch (err) {
      setError({ title: 'Nije povezano', message: errorMessage(err) });
    }
  };

  const name = displayIngredientName(ingredient?.name ?? 'Namirnica');
  const screenOptions = { title: sentenceCase(name), headerTitle: '' };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Namirnica' }} />
        <SkeletonList rows={4} />
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Namirnica' }} />
        <EmptyState
          title="Namirnica nije pronađena"
          message="Možda je obrisana na drugom uređaju."
          actionTitle="Nazad"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          ...screenOptions,
          headerRight: () => (
            <IconButton icon="ellipsis-horizontal" label="Još radnji" onPress={() => setMenuOpen(true)} />
          ),
        }}
      />
      <FormScroll contentContainerStyle={styles.content}>
        <HeroHeader
          emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
          tint={categoryTint(ingredient?.category)}
          title={name}
          subtitle={ingredient?.category}
          onEmojiPress={ingredient ? () => editIngredientEmoji(ingredient) : undefined}
          emojiLabel={`Promeni ikonicu za ${name}`}
        />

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
                keyboardType="decimal-pad"
                error={quantityError}
              />
            </View>
            <View style={styles.half}>
              <UnitPicker value={unit} onChange={setUnit} />
            </View>
          </FieldRow>
        )}

        {trackPresence || unitTypeMap[unit] === 'volume' ? null : (
          <Input
            label="Težina jednog komada (g)"
            value={pieceGrams}
            onChangeText={setPieceGrams}
            keyboardType="decimal-pad"
            placeholder={
              gramsPerUnit(ingredient?.name ?? '', 'kom') !== null
                ? `prosečno ${gramsPerUnit(ingredient?.name ?? '', 'kom')}`
                : 'nije poznata'
            }
          />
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
          multiline
        />

        <Button
          title="Sačuvaj izmene"
          onPress={handleUpdate}
          loading={saving}
          disabled={!!quantityError}
        />
      </FormScroll>
      <ActionMenuSheet
        visible={menuOpen}
        title={sentenceCase(name)}
        onClose={() => setMenuOpen(false)}
        actions={[
          ...(otherIngredients.length > 0
            ? [{ label: 'Spoji duplikat', icon: 'git-merge-outline' as const, onPress: () => setPickerOpen(true) }]
            : []),
          { label: 'Obriši namirnicu', icon: 'trash-outline' as const, onPress: handleDelete, destructive: true },
        ]}
      />

      <IngredientPickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        ingredients={otherIngredients}
        title="Spoji duplikat"
        subtitle="Izaberi duplikat koji nestaje. Recepti će koristiti ovu namirnicu."
        confirmLabel="Spoji"
        confirmMessage={(other) => `${other} nestaje. Recepti će koristiti ${name}.`}
        onConfirm={(absorb) => void handleLink(absorb)}
      />

      {ingredientEmojiSheet}

      <ConfirmSheet
        visible={confirmDelete}
        title="Obriši namirnicu"
        message="Namirnica nestaje iz kuhinje. Ovo se ne može opozvati."
        confirmLabel="Obriši"
        variant="danger"
        loading={deleteItem.isPending}
        onConfirm={() =>
          deleteItem.mutate(id, {
            onSuccess: () => {
              setConfirmDelete(false);
              router.back();
            },
            onError: (err) => {
              setConfirmDelete(false);
              setError({ title: 'Nije obrisano', message: errorMessage(err) });
            },
          })
        }
        onCancel={() => setConfirmDelete(false)}
      />
      <ConfirmSheet
        visible={error !== null}
        title={error?.title ?? ''}
        message={error?.message ?? ''}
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
