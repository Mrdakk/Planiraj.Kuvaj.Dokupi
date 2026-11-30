import { useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from 'react-native';
import { Button } from '@/components/ui/Button';
import { ChipToggleRow } from '@/components/ui/ChipRow';
import { EmojiBadge } from '@/components/ui/EmojiBadge';
import { Field, FieldRow } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/SelectField';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { UnitPicker } from '@/components/ui/UnitPicker';
import { Card } from '@/components/ui/Card';
import { dishEmojis } from '@/constants/categoryEmojis';
import { getIngredientEmoji } from '@/constants/emojis';
import { sameIngredientKey } from '@/constants/ingredientEmojis';
import { dishTypes, mealTypes, type DishType, type MealType } from '@/constants/categories';
import { colors, hit, iconSize, spacing, typography } from '@/constants/theme';
import { categoryTint } from '@/constants/tints';
import { IngredientEditActions } from '@/features/ingredients/IngredientEditActions';
import { IngredientPickerSheet } from '@/features/ingredients/IngredientPickerSheet';
import { IngredientRenameSheet } from '@/features/ingredients/IngredientRenameSheet';
import { useIngredients } from '@/hooks/useIngredients';
import { formatEditableQuantity } from '@/lib/formatQuantity';
import { canonicalIngredientName, displayIngredientName } from '@/lib/ingredientNames';
import { sentenceCase } from '@/lib/sentenceCase';
import {
  recipeFormToInput,
  type RecipeFormData,
  type RecipeFormErrors,
  type RecipeFormIngredient,
} from './recipeFormInput';
import type { CreateRecipeInput } from './service';
import type { Ingredient, RecipeWithIngredients } from '@/types';

export type { RecipeFormData, RecipeFormIngredient };

const DISH_OPTIONS: { value: DishType | ''; label: string; emoji?: string }[] = [
  { value: '', label: 'Nije izabrano', emoji: '🍽️' },
  ...dishTypes.map((type) => ({ value: type, label: type, emoji: dishEmojis[type] })),
];

interface RecipeFormProps {
  defaultValues?: RecipeWithIngredients;
  onSubmit: (input: CreateRecipeInput) => void;
  submitTitle: string;
  loading?: boolean;
}

export function RecipeForm({
  defaultValues,
  onSubmit,
  submitTitle,
  loading,
}: RecipeFormProps) {
  const { data: catalog } = useIngredients();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [errors, setErrors] = useState<RecipeFormErrors>({ ingredientRows: {} });
  const [form, setForm] = useState<RecipeFormData>(() => {
    if (defaultValues) {
      return {
        name: defaultValues.name,
        description: defaultValues.description ?? '',
        baseServings: formatEditableQuantity(defaultValues.baseServings),
        prepTimeMinutes:
          defaultValues.prepTimeMinutes != null ? String(defaultValues.prepTimeMinutes) : '',
        mealTypes: defaultValues.mealTypes.length > 0 ? defaultValues.mealTypes : ['Ručak'],
        dishType: defaultValues.dishType ?? '',
        steps: defaultValues.steps.join('\n'),
        notes: defaultValues.notes ?? '',
        ingredients: defaultValues.ingredients.map((i) => {
          const rawName = canonicalIngredientName(i.ingredientName ?? '');
          return {
            id: i.id,
            ingredientId: i.ingredientId,
            rawName,
            sourceName: rawName,
            quantity: formatEditableQuantity(i.quantity),
            unit: i.unit,
            notes: i.notes ?? '',
            optional: i.optional ?? false,
          };
        }),
      };
    }
    return {
      name: '',
      description: '',
      baseServings: '4',
      prepTimeMinutes: '',
      mealTypes: ['Ručak'],
      dishType: '',
      steps: '',
      notes: '',
      ingredients: [{ rawName: '', quantity: '', unit: 'kom', notes: '' }],
    };
  });

  const selected = selectedIndex !== null ? form.ingredients[selectedIndex] : null;

  const updateField = <K extends keyof RecipeFormData,>(field: K, value: RecipeFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateIngredient = (
    index: number,
    field: keyof RecipeFormIngredient,
    value: string
  ) => {
    setForm((prev) => {
      const ingredients = prev.ingredients.map((item, i) => {
        if (i !== index) return item;
        return { ...item, [field]: value } as RecipeFormIngredient;
      });
      return { ...prev, ingredients };
    });
  };

  const patchIngredient = (index: number, patch: Partial<RecipeFormIngredient>) => {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  };

  const addIngredient = () => {
    const nextIndex = form.ingredients.length;
    setForm((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, { rawName: '', quantity: '', unit: 'kom', notes: '' }],
    }));
    setSelectedIndex(nextIndex);
    setRenameOpen(true);
  };

  const removeIngredient = (index: number) => {
    setForm((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index),
    }));
    setSelectedIndex((current) => {
      if (current === null) return current;
      if (current === index) return null;
      if (current > index) return current - 1;
      return current;
    });
  };

  const handleLink = (keep: Ingredient) => {
    if (selectedIndex === null) return;
    const current = form.ingredients[selectedIndex];
    patchIngredient(selectedIndex, {
      rawName: keep.name,
      linkToIngredientId: keep.id,
      sourceName: current?.sourceName || current?.rawName || keep.name,
    });
    setSelectedIndex(null);
  };

  const handleRename = (name: string) => {
    if (selectedIndex === null) return;
    const current = form.ingredients[selectedIndex];
    patchIngredient(selectedIndex, {
      rawName: name,
      linkToIngredientId: undefined,
      sourceName: current?.sourceName || current?.rawName || name,
    });
    setSelectedIndex(null);
  };

  const toggleMealType = (value: string) => {
    const item = value as MealType;
    setForm((prev) => {
      const selected = prev.mealTypes.includes(item)
        ? prev.mealTypes.filter((type) => type !== item)
        : [...prev.mealTypes, item];
      return { ...prev, mealTypes: selected.length > 0 ? selected : prev.mealTypes };
    });
  };

  const handleSubmit = () => {
    const result = recipeFormToInput(form);
    setErrors(result.errors);
    if (result.input) onSubmit(result.input);
  };

  const hasErrors =
    !!(errors.name || errors.baseServings || errors.prepTimeMinutes || errors.ingredients) ||
    Object.keys(errors.ingredientRows).length > 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Input
        label="Naziv recepta"
        value={form.name}
        onChangeText={(text) => updateField('name', text)}
        placeholder="npr. Pasta bolonjeze"
        error={errors.name}
      />

      <Input
        label="Opis"
        value={form.description}
        onChangeText={(text) => updateField('description', text)}
        placeholder="Kratak opis"
        multiline
      />

      <FieldRow>
        <View style={styles.half}>
          <Input
            label="Broj porcija"
            value={form.baseServings}
            onChangeText={(text) => updateField('baseServings', text)}
            placeholder="4"
            keyboardType="decimal-pad"
            error={errors.baseServings}
          />
        </View>
        <View style={styles.half}>
          <Input
            label="Vreme pripreme (min)"
            value={form.prepTimeMinutes}
            onChangeText={(text) => updateField('prepTimeMinutes', text)}
            placeholder="30"
            keyboardType="number-pad"
            error={errors.prepTimeMinutes}
          />
        </View>
      </FieldRow>

      <Field label="Za koji obrok">
        <ChipToggleRow items={mealTypes} selected={form.mealTypes} onToggle={toggleMealType} />
      </Field>

      <SelectField
        label="Tip jela"
        value={form.dishType}
        onChange={(value) => updateField('dishType', value)}
        options={DISH_OPTIONS}
      />

      <Input
        label="Koraci pripreme"
        value={form.steps}
        onChangeText={(text) => updateField('steps', text)}
        placeholder="Jedan korak po redu"
        multiline
        numberOfLines={4}
      />

      <Input
        label="Napomena"
        value={form.notes}
        onChangeText={(text) => updateField('notes', text)}
        placeholder="Dodatne napomene"
        multiline
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Sastojci</Text>
        <Text style={styles.hint}>Dodirni naziv za Preimenuj ili Poveži.</Text>
      </View>
      {errors.ingredients ? <Text style={styles.errorText}>{errors.ingredients}</Text> : null}

      {form.ingredients.map((ingredient, index) => {
        const name = displayIngredientName(ingredient.rawName);
        const label = ingredient.rawName.trim() ? name : 'Dodaj naziv';
        const showActions = selectedIndex === index;
        const known = catalog?.find((row) => sameIngredientKey(row.name, ingredient.rawName));
        return (
          <Card key={ingredient.id ?? index}>
            <View style={styles.ingredientHead}>
              <Pressable
                onPress={() => {
                  const empty = !ingredient.rawName.trim();
                  if (selectedIndex === index && !empty) {
                    setSelectedIndex(null);
                    return;
                  }
                  setSelectedIndex(index);
                  if (empty) setRenameOpen(true);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.nameHit, pressed && styles.pressed]}
              >
                <EmojiBadge
                  emoji={
                    ingredient.rawName.trim()
                      ? getIngredientEmoji(name, known?.category, known?.emoji, known?.emojiSource)
                      : '🥣'
                  }
                  name={name}
                  tint={categoryTint(known?.category)}
                />
                <Text
                  style={[styles.ingredientName, !ingredient.rawName.trim() && styles.ingredientEmpty]}
                  numberOfLines={2}
                >
                  {sentenceCase(label)}
                </Text>
                <Ionicons
                  name={showActions ? 'chevron-up' : 'chevron-down'}
                  size={iconSize.sm}
                  color={colors.textMuted}
                />
              </Pressable>
              <IconButton
                icon="trash-outline"
                label={`Ukloni sastojak ${label}`}
                color={colors.danger}
                onPress={() => removeIngredient(index)}
              />
            </View>
            {showActions ? (
              <IngredientEditActions
                onRename={() => setRenameOpen(true)}
                onLink={() => setPickerOpen(true)}
              />
            ) : null}

            <FieldRow>
              <View style={styles.half}>
                <Input
                  label="Količina"
                  value={ingredient.quantity}
                  onChangeText={(text) => updateIngredient(index, 'quantity', text)}
                  placeholder="npr. 600"
                  keyboardType="decimal-pad"
                  error={errors.ingredientRows[index]}
                />
              </View>
              <View style={styles.half}>
                <UnitPicker value={ingredient.unit} onChange={(unit) => patchIngredient(index, { unit })} />
              </View>
            </FieldRow>

            <Input
              label="Napomena"
              value={ingredient.notes}
              onChangeText={(text) => updateIngredient(index, 'notes', text)}
              placeholder="npr. bez kostiju"
            />

            <ToggleRow
              label="Po želji"
              subtitle="Ne računa se u „fali“ i ne skida se iz kuhinje."
              value={!!ingredient.optional}
              onValueChange={(optional) => patchIngredient(index, { optional })}
            />

          </Card>
        );
      })}

      <Button
        title="Dodaj sastojak"
        icon="add"
        variant="secondary"
        onPress={addIngredient}
      />

      <View style={styles.submitButton}>
        {hasErrors ? (
          <Text style={styles.errorText}>Proveri polja označena crvenom bojom.</Text>
        ) : null}
        <Button title={submitTitle} onPress={handleSubmit} loading={loading} />
      </View>
    </ScrollView>
    <IngredientPickerSheet
      visible={pickerOpen}
      onClose={() => setPickerOpen(false)}
      ingredients={catalog ?? []}
      excludeIds={[
        selected?.linkToIngredientId,
        selected?.ingredientId,
      ].filter((id): id is string => Boolean(id))}
      title="Poveži namirnice"
      subtitle="Izaberi namirnicu koja ostaje. Ova iz recepta će nestati."
      confirmLabel="Poveži"
      confirmMessage={(keep) =>
        `${displayIngredientName(selected?.rawName || selected?.sourceName)} nestaje. Recepti će koristiti ${keep}.`
      }
      onConfirm={handleLink}
    />
    <IngredientRenameSheet
      visible={renameOpen}
      onClose={() => setRenameOpen(false)}
      initialName={selected?.rawName ?? ''}
      onSave={handleRename}
    />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl * 2,
    gap: spacing.lg,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.danger,
  },
  half: {
    flex: 1,
  },
  section: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
  },
  hint: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  ingredientHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginRight: -spacing.sm,
  },
  nameHit: {
    flex: 1,
    minWidth: 0,
    minHeight: hit.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  ingredientName: {
    ...typography.bodyStrong,
    color: colors.text,
    flexShrink: 1,
  },
  ingredientEmpty: {
    color: colors.primary,
  },
  submitButton: {
    gap: spacing.sm,
  },
});
