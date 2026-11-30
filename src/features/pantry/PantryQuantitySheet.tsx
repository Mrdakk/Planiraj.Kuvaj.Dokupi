import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { AppSheet, SheetFooter } from '@/components/ui/AppSheet';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipWrap } from '@/components/ui/ChipRow';
import { amountStep, StepperRow } from '@/components/ui/Stepper';
import { useUpdatePantryItem } from '@/hooks/usePantryItems';
import { formatAmount } from '@/lib/formatQuantity';
import { sentenceCase } from '@/lib/sentenceCase';
import type { PantryItem } from '@/types';

function round(value: number): number {
  return Math.round(Math.max(0, value) * 1000) / 1000;
}

/** Quick change of a kitchen amount: − / + and "used half", "used all", "+ a pack". */
export function PantryQuantitySheet({
  item,
  name,
  onClose,
}: {
  item: PantryItem | null;
  name: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const update = useUpdatePantryItem();
  const [quantity, setQuantity] = useState(0);

  useEffect(() => {
    if (item) setQuantity(item.quantity);
  }, [item]);

  if (!item) return <AppSheet visible={false} onClose={onClose} title="" />;

  const step = amountStep(item.unit, Math.max(item.quantity, 1));
  const pack = item.unit === 'g' || item.unit === 'ml' ? 500 : 1;
  const quick: { label: string; value: number }[] = [
    { label: 'Potrošeno pola', value: round(quantity / 2) },
    { label: 'Sve potrošeno', value: 0 },
    { label: `+ ${formatAmount(pack, item.unit)}`, value: round(quantity + pack) },
  ];

  const save = () => {
    update.mutate({ ...item, quantity: round(quantity), updatedAt: new Date().toISOString() }, { onSuccess: onClose });
  };

  return (
    <AppSheet
      visible
      onClose={onClose}
      title={sentenceCase(name)}
      subtitle={`Sad imaš ${formatAmount(item.quantity, item.unit)}`}
      icon="basket-outline"
      footer={<SheetFooter confirmLabel="Sačuvaj" onConfirm={save} onCancel={onClose} loading={update.isPending} />}
    >
      <StepperRow
        label="Količina"
        value={formatAmount(quantity, item.unit)}
        onMinus={() => setQuantity((value) => round(value - step))}
        onPlus={() => setQuantity((value) => round(value + step))}
        minusDisabled={quantity <= 0}
      />
      <ChipWrap>
        {quick.map((option) => (
          <Chip key={option.label} label={option.label} onPress={() => setQuantity(option.value)} />
        ))}
      </ChipWrap>
      <Button
        title="Rok, napomena i ostalo"
        icon="options-outline"
        variant="ghost"
        onPress={() => {
          onClose();
          router.push(`/pantry/${item.id}`);
        }}
      />
    </AppSheet>
  );
}
