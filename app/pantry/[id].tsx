import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQueryClient } from '@tanstack/react-query';
import { colors, typography, spacing, borderRadius, hit } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DateField } from '@/components/ui/DateField';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { AppSheet } from '@/components/ui/AppSheet';
import { ListRow } from '@/components/ui/ListRow';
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
import { displayIngredientName, ingredientMatchesSearch } from '@/lib/ingredientNames';
import { getIngredientEmoji } from '@/constants/emojis';
import { useIngredientEmojiEditor } from '@/features/ingredients/IngredientEmojiSheet';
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
  const [search, setSearch] = useState('');
  const [pendingAbsorb, setPendingAbsorb] = useState<Ingredient | null>(null);
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const ingredient = ingredients?.find((i) => i.id === item?.ingredientId);

  const otherIngredients = useMemo(() => {
    if (!item || !pantryItems || !ingredients) return [];
    return linkableIngredients(item, pantryItems, ingredients);
  }, [item, pantryItems, ingredients]);

  const filteredOthers = useMemo(
    () => otherIngredients.filter((row) => ingredientMatchesSearch(row.name, search)),
    [otherIngredients, search]
  );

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

  const closePicker = () => {
    setPickerOpen(false);
    setSearch('');
  };

  const handleLink = async () => {
    if (!ingredient || !pendingAbsorb || linking) return;
    setLinking(true);
    try {
      await linkIngredients(pendingAbsorb.id, ingredient.id);
      await invalidateAfterPantryChange(queryClient);
      setPendingAbsorb(null);
    } catch (err) {
      setError({ title: 'Nije povezano', message: errorMessage(err) });
      setPendingAbsorb(null);
    } finally {
      setLinking(false);
    }
  };

  const name = displayIngredientName(ingredient?.name ?? 'Namirnica');
  const screenOptions = { title: name };
  const absorbName = pendingAbsorb ? displayIngredientName(pendingAbsorb.name) : '';

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <Stack.Screen options={{ title: 'Namirnica' }} />
        <Text style={styles.subtitle}>Učitavanje...</Text>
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
            <Pressable
              onPress={() => setMenuOpen(true)}
              hitSlop={hit.slop}
              accessibilityRole="button"
              accessibilityLabel="Još radnji"
              style={{ minWidth: hit.min, minHeight: hit.min, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="ellipsis-horizontal" size={24} color={colors.text} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Pressable
            onPress={() => ingredient && editIngredientEmoji(ingredient)}
            disabled={!ingredient}
            accessibilityRole="button"
            accessibilityLabel={`Promeni ikonicu za ${name}`}
          >
            <EmojiBadge
              emoji={getIngredientEmoji(name, ingredient?.category, ingredient?.emoji, ingredient?.emojiSource)}
              size={112}
              name={name}
            />
          </Pressable>
          <Text style={styles.emojiHint}>Dodirni ikonicu da je promeniš</Text>
          <Text style={styles.title}>{name}</Text>
          {ingredient?.category ? (
            <Text style={styles.category}>{ingredient.category}</Text>
          ) : null}
        </View>

        <View>
          <Text style={styles.label}>Pratim</Text>
          <SegmentedControl
            options={TRACK_OPTIONS}
            value={trackPresence ? 'presence' : 'amount'}
            onChange={(value) => setTrackPresence(value === 'presence')}
          />
        </View>

        {trackPresence ? (
          <ToggleRow label="Imam" value={inStock} onValueChange={setInStock} />
        ) : (
          <View style={styles.row}>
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
          </View>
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
      </ScrollView>
      <ActionMenuSheet
        visible={menuOpen}
        title={name}
        onClose={() => setMenuOpen(false)}
        actions={[
          ...(otherIngredients.length > 0
            ? [{ label: 'Spoji duplikat', icon: 'git-merge-outline' as const, onPress: () => setPickerOpen(true) }]
            : []),
          { label: 'Obriši namirnicu', icon: 'trash-outline' as const, onPress: handleDelete, destructive: true },
        ]}
      />

      <AppSheet
        visible={pickerOpen}
        onClose={closePicker}
        title="Spoji duplikat"
        subtitle="Izaberi duplikat koji nestaje. Recepti će koristiti ovu namirnicu."
        icon="git-merge-outline"
        scrollable={false}
      >
        <View style={styles.search}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Traži namirnicu..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>
        {filteredOthers.length === 0 ? (
          <Text style={styles.empty}>Nema namirnice za ovu pretragu.</Text>
        ) : (
          <ScrollView
            style={styles.pickerList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {filteredOthers.map((other) => {
              const otherName = displayIngredientName(other.name);
              return (
                <View key={other.id} style={styles.pickerRow}>
                  <ListRow
                    emoji={getIngredientEmoji(otherName, other.category, other.emoji, other.emojiSource)}
                    title={otherName}
                    subtitle={other.category}
                    onPress={() => {
                      closePicker();
                      setPendingAbsorb(other);
                    }}
                    plain
                  />
                </View>
              );
            })}
          </ScrollView>
        )}
      </AppSheet>

      {ingredientEmojiSheet}

      <ConfirmSheet
        visible={pendingAbsorb !== null}
        title="Spoji duplikat"
        message={`${absorbName} nestaje. Recepti će koristiti ${name}.`}
        confirmLabel="Spoji"
        variant="warning"
        loading={linking}
        onConfirm={handleLink}
        onCancel={() => {
          if (linking) return;
          setPendingAbsorb(null);
        }}
      />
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
    paddingBottom: spacing.xxxl,
    gap: spacing.md,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  emojiHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: -spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
  },
  category: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  pickerContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    padding: spacing.lg,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.sheetField,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    marginBottom: spacing.sm,
  },
  searchInput: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    paddingVertical: spacing.sm,
  },
  pickerList: {
    maxHeight: 360,
  },
  pickerRow: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  empty: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
