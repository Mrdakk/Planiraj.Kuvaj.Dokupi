import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { CalendarSheet } from '@/components/ui/CalendarSheet';
import { Field, PickerButton } from '@/components/ui/Field';
import { colors, iconSize } from '@/constants/theme';
import { formatPickedDay } from '@/lib/dates';

interface DateFieldProps {
  label: string;
  value: string | null;
  onChange: (isoDate: string | null) => void;
  optional?: boolean;
  placeholder?: string;
  minimumDate?: string;
}

export function DateField({
  label,
  value,
  onChange,
  optional = false,
  placeholder = 'Izaberi datum',
  minimumDate,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <Field label={label}>
      <PickerButton
        label={label}
        value={formatPickedDay(value) || null}
        placeholder={placeholder}
        leading={<Ionicons name="calendar-outline" size={iconSize.md - 2} color={colors.primary} />}
        onPress={() => setOpen(true)}
      />
      <CalendarSheet
        visible={open}
        title={label}
        value={value || null}
        minimumDate={minimumDate}
        onSelect={onChange}
        onClear={optional ? () => onChange(null) : undefined}
        onClose={() => setOpen(false)}
      />
    </Field>
  );
}
