import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { AppSheet } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { FieldRow } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { UnitPicker } from '@/components/ui/UnitPicker';
import { useToast } from '@/components/ui/Toast';
import { spacing } from '@/constants/theme';
import type { Unit } from '@/constants/units';
import { nowISO } from '@/database/repository';
import { invalidateAfterShoppingChange } from '@/hooks/invalidate';
import { displayIngredientName } from '@/lib/ingredientNames';
import { formatEditableQuantity, parsePositiveQuantity } from '@/lib/formatQuantity';
import { sentenceCase } from '@/lib/sentenceCase';
import { generateUUID } from '@/lib/uuid';
import { ingredientRepository, shoppingItemRepository } from '@/services/repositories';
import { updateShoppingItemDetails } from './service';
import type { Ingredient, ShoppingItem } from '@/types';

/** Change a list item's amount or remove it, without leaving the list. */
export function ShoppingItemSheet({
  item,
  ingredient,
  onClose,
}: {
  item: ShoppingItem | null;
  ingredient?: Ingredient;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<Unit>('kom');
  const [rememberPack, setRememberPack] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setQuantity(formatEditableQuantity(item.quantity));
    setUnit(item.unit);
    setRememberPack(false);
  }, [item]);

  const parsed = parsePositiveQuantity(quantity);
  const name = displayIngredientName(item?.name);

  const save = async () => {
    if (!item || parsed === null || saving) return;
    setSaving(true);
    try {
      await updateShoppingItemDetails(item, parsed, unit);
      if (rememberPack && ingredient) {
        await ingredientRepository.update({
          ...ingredient,
          packageSize: parsed,
          packageUnit: unit,
          updatedAt: nowISO(),
        });
      }
      await invalidateAfterShoppingChange(queryClient);
      onClose();
    } catch (err) {
      showToast({ message: err instanceof Error ? err.message : 'Nije sačuvano. Pokušaj ponovo.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!item) return;
    const removed = item;
    await shoppingItemRepository.delete(removed.id);
    await invalidateAfterShoppingChange(queryClient);
    onClose();
    showToast({
      message: `${name} je sklonjeno sa liste`,
      actionLabel: 'Poništi',
      onAction: async () => {
        await shoppingItemRepository.insert({ ...removed, id: generateUUID(), updatedAt: nowISO() });
        await invalidateAfterShoppingChange(queryClient);
      },
    });
  };

  return (
    <AppSheet
      visible={item !== null}
      onClose={onClose}
      title={sentenceCase(name)}
      icon="cart-outline"
      footer={
        <View style={styles.actions}>
          <Button title="Sačuvaj" onPress={save} loading={saving} disabled={parsed === null} />
          <Button title="Skloni sa liste" variant="ghost" icon="trash-outline" onPress={() => void remove()} />
        </View>
      }
    >
      <FieldRow>
        <View style={styles.half}>
          <Input
            label="Količina"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            error={quantity.trim() && parsed === null ? 'Količina mora biti veća od 0.' : undefined}
          />
        </View>
        <View style={styles.half}>
          <UnitPicker value={unit} onChange={setUnit} />
        </View>
      </FieldRow>
      {ingredient ? (
        <ToggleRow
          label="Ovo je pakovanje"
          subtitle="Ubuduće kupujem u ovim pakovanjima."
          value={rememberPack}
          onValueChange={setRememberPack}
        />
      ) : null}
    </AppSheet>
  );
}

const styles = StyleSheet.create({
  half: {
    flex: 1,
  },
  actions: {
    gap: spacing.xs,
  },
});
