import { useState } from 'react';
import { Platform, StyleSheet, TextInput, type TextInputProps, type TextStyle } from 'react-native';
import { Field } from '@/components/ui/Field';
import { colors, layout, radii, spacing, typography } from '@/constants/theme';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, style, onFocus, onBlur, multiline, ...rest }: InputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <Field label={label} error={error} hint={hint}>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multiline,
          rest.editable === false && styles.locked,
          focused && styles.focused,
          error ? styles.invalid : null,
          style,
        ]}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        accessibilityLabel={label}
        accessibilityHint={error}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        {...rest}
      />
    </Field>
  );
}

/** Browsers draw their own black focus ring; fields show focus with the border instead. */
export const noWebOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

const styles = StyleSheet.create({
  input: {
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radii.field,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md + spacing.xxs,
    paddingVertical: spacing.md,
    minHeight: layout.controlHeight,
    ...noWebOutline,
  },
  multiline: {
    minHeight: layout.controlHeight * 1.6,
    textAlignVertical: 'top',
  },
  locked: {
    opacity: 0.6,
  },
  focused: {
    borderColor: colors.primary,
  },
  invalid: {
    borderColor: colors.danger,
  },
});
