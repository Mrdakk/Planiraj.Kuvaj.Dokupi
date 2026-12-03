import { useEffect, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, typography, spacing } from '@/constants/theme';
import { categoryTint, recipeTint } from '@/constants/tints';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { FormScroll } from '@/components/ui/FormScroll';
import { HeroHeader, type HeroFact } from '@/components/ui/HeroHeader';
import { Input } from '@/components/ui/Input';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StepList } from '@/components/ui/StepList';
import { StatusPill } from '@/components/ui/StockPill';
import { sameIngredientKey } from '@/constants/ingredientEmojis';
import { IngredientEditActions } from '@/features/ingredients/IngredientEditActions';
import { IngredientPickerSheet } from '@/features/ingredients/IngredientPickerSheet';
import { IngredientRenameSheet } from '@/features/ingredients/IngredientRenameSheet';
import { createRecipeWithIngredients, type RecipeIngredientInput } from '@/features/recipes/service';
import { useCaptionReader } from '@/features/recipes/CaptionReader';
import {
  importRecipeFromCaption,
  importRecipeFromText,
  importRecipeFromUrl,
  type ImportedRecipe,
} from '@/features/recipes/importFromUrl';
import { socialPlatform, type SocialPlatform } from '@/features/recipes/socialCaption';
import { useIngredients } from '@/hooks/useIngredients';
import { invalidateAfterRecipeChange } from '@/hooks/invalidate';
import { formatAmount } from '@/lib/formatQuantity';
import { formatServings } from '@/lib/formatServings';
import { displayIngredientName } from '@/lib/ingredientNames';
import { getIngredientEmoji, getRecipeEmoji } from '@/constants/emojis';
import type { Ingredient } from '@/types';

const MODES = [
  { value: 'Link', label: 'Link' },
  { value: 'Tekst', label: 'Tekst' },
] as const;

const PLATFORM_NAMES: Record<SocialPlatform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
};

function captionMissingMessage(platform: SocialPlatform): string {
  return `Opis te ${PLATFORM_NAMES[platform]} objave nije mogao da se pročita. Otvori objavu u aplikaciji, kopiraj opis i nalepi ga ovde.`;
}

function previewFacts(recipe: ImportedRecipe): HeroFact[] {
  return [
    ...(recipe.prepTimeMinutes ? [{ icon: 'time-outline' as const, label: `${recipe.prepTimeMinutes} min` }] : []),
    { icon: 'people-outline', label: formatServings(recipe.baseServings) },
    ...(recipe.mealTypes?.length ? [{ icon: 'calendar-outline' as const, label: recipe.mealTypes.join(', ') }] : []),
    ...(recipe.dishType ? [{ icon: 'restaurant-outline' as const, label: recipe.dishType }] : []),
  ];
}

export default function ImportRecipeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: ingredients } = useIngredients();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'Link' | 'Tekst'>(params.mode === 'text' ? 'Tekst' : 'Link');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<ImportedRecipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const captionReader = useCaptionReader();

  // A link copied in another app (TikTok, a site) is filled in for you.
  useEffect(() => {
    if (mode !== 'Link') return;
    let active = true;
    Clipboard.getStringAsync()
      .then((text) => {
        const value = text.trim();
        if (active && /^https?:\/\/\S+$/i.test(value)) setUrl((current) => current || value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode]);

  const selected = preview && selectedIndex !== null ? preview.ingredients[selectedIndex] : null;

  /** Social posts are read on the phone, since their sites no longer answer a server. */
  const importLink = async (link: string): Promise<ImportedRecipe | null> => {
    const platform = socialPlatform(link);
    if (!platform || !captionReader.available) return importRecipeFromUrl(link);
    const caption = await captionReader.read(link, platform);
    if (caption) return importRecipeFromCaption(caption, link);
    setMode('Tekst');
    setError(captionMissingMessage(platform));
    return null;
  };

  const handleRead = async () => {
    setLoading(true);
    setPreview(null);
    setSelectedIndex(null);
    try {
      const imported = mode === 'Tekst' ? await importRecipeFromText(text) : await importLink(url.trim());
      if (!imported) return;
      setPreview({
        ...imported,
        ingredients: imported.ingredients.map((item) => ({
          ...item,
          sourceName: item.sourceName ?? item.rawName,
        })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Proveri link i internet, pa pokušaj ponovo.');
    } finally {
      setLoading(false);
    }
  };

  const updateIngredient = (index: number, patch: Partial<RecipeIngredientInput>) => {
    setPreview((current) => {
      if (!current) return current;
      return {
        ...current,
        ingredients: current.ingredients.map((item, i) => (i === index ? { ...item, ...patch } : item)),
      };
    });
  };

  const handleLink = (keep: Ingredient) => {
    if (selectedIndex === null) return;
    const current = preview?.ingredients[selectedIndex];
    updateIngredient(selectedIndex, {
      rawName: keep.name,
      linkToIngredientId: keep.id,
      sourceName: current?.sourceName ?? current?.rawName,
    });
    setSelectedIndex(null);
  };

  const handleRename = (name: string) => {
    if (selectedIndex === null) return;
    const current = preview?.ingredients[selectedIndex];
    updateIngredient(selectedIndex, {
      rawName: name,
      linkToIngredientId: undefined,
      sourceName: current?.sourceName ?? current?.rawName,
    });
    setSelectedIndex(null);
  };

  const handleSave = async () => {
    if (!preview || saving) return;
    setSaving(true);
    try {
      const recipe = await createRecipeWithIngredients(preview);
      await invalidateAfterRecipeChange(queryClient);
      router.replace(`/recipes/${recipe.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recept nije sačuvan. Pokušaj ponovo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: 'Uvoz recepta',
        }}
      />
      {preview ? (
        <ScrollView contentContainerStyle={styles.preview} showsVerticalScrollIndicator={false}>
          <HeroHeader
            emoji={getRecipeEmoji(preview.name, preview.emoji)}
            tint={recipeTint(preview.mealTypes)}
            title={preview.name}
            subtitle={preview.description ?? undefined}
            facts={previewFacts(preview)}
          />

          <View>
            <SectionTitle detail="dodirni da izmeniš">Sastojci</SectionTitle>
            <ListGroup>
              {preview.ingredients.map((item, index) => {
                const linked = ingredients?.find((row) => row.id === item.linkToIngredientId);
                const name = displayIngredientName(item.rawName || linked?.name);
                const known =
                  linked ?? ingredients?.find((row) => sameIngredientKey(row.name, item.rawName ?? ''));
                return (
                  <View key={`${item.sourceName ?? item.rawName}-${index}`}>
                    <ListRow
                      emoji={getIngredientEmoji(name, linked?.category, linked?.emoji, linked?.emojiSource)}
                      tint={categoryTint(known?.category)}
                      title={name}
                      subtitle={[formatAmount(item.quantity, item.unit), item.notes].filter(Boolean).join(' · ')}
                      badge={<StatusPill label={known ? 'Postoji' : 'Novo'} tone={known ? 'ok' : 'neutral'} />}
                      onPress={() => setSelectedIndex((current) => (current === index ? null : index))}
                    />
                    {selectedIndex === index ? (
                      <View style={styles.ingredientActions}>
                        <IngredientEditActions
                          onRename={() => setRenameOpen(true)}
                          onLink={() => setPickerOpen(true)}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </ListGroup>
          </View>

          {preview.steps.length > 0 ? (
            <View>
              <SectionTitle>Koraci pripreme</SectionTitle>
              <StepList steps={preview.steps} />
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button title="Sačuvaj recept" onPress={handleSave} loading={saving} disabled={saving} />
            <Button
              title="Otkaži"
              onPress={() => {
                setPreview(null);
                setSelectedIndex(null);
              }}
              variant="outline"
              disabled={saving}
            />
          </View>
        </ScrollView>
      ) : (
        <FormScroll contentContainerStyle={styles.content}>
          <SegmentedControl options={MODES} value={mode} onChange={setMode} />
          {mode === 'Link' ? (
            <>
              <Text style={styles.help}>
                Nalepi link recepta ili javne objave sa TikTok-a, Instagrama, Facebook-a ili YouTube-a.
                Radi kad su sastojci na stranici, u opisu ili u titlovima. Prvo ćeš videti pregled, pa tek
                onda biraš da sačuvaš. Kuhinja se ne menja.
              </Text>
              <Input
                label="Link"
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder="https://www.tiktok.com/@…/video/…"
              />
            </>
          ) : (
            <>
              <Text style={styles.help}>
                Nalepi sirovi recept — sastojci i koraci kako god stoje. Prvo ćeš videti pregled, pa tek
                onda biraš da sačuvaš. Kuhinja se ne menja.
              </Text>
              <Input
                label="Tekst recepta"
                value={text}
                onChangeText={setText}
                multiline
                textAlignVertical="top"
                placeholder={'Musaka\n500 g mesa\n4 krompira\nIsprži meso, pa složi sa krompirom.'}
                style={styles.textPaste}
              />
            </>
          )}
          <Button
            title="Učitaj recept"
            icon="sparkles"
            onPress={handleRead}
            loading={loading}
            disabled={(mode === 'Link' ? !url.trim() : text.trim().length < 40) || loading}
          />
        </FormScroll>
      )}
      {captionReader.element}
      <IngredientPickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        ingredients={ingredients ?? []}
        excludeIds={selected?.linkToIngredientId ? [selected.linkToIngredientId] : []}
        title="Poveži namirnice"
        subtitle="Izaberi namirnicu koja ostaje. Ova iz recepta će nestati."
        confirmLabel="Poveži"
        confirmMessage={(keep) =>
          `${displayIngredientName(selected?.rawName ?? selected?.sourceName)} nestaje. Recepti će koristiti ${keep}.`
        }
        onConfirm={handleLink}
      />
      <IngredientRenameSheet
        visible={renameOpen}
        onClose={() => setRenameOpen(false)}
        initialName={selected?.rawName ?? ''}
        onSave={handleRename}
      />
      <ConfirmSheet
        visible={error !== null}
        title="Uvoz nije uspeo"
        message={error ?? ''}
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
    gap: spacing.lg,
  },
  help: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    padding: spacing.md,
    borderRadius: radii.field,
    backgroundColor: colors.surfaceAlt,
  },
  textPaste: {
    minHeight: 200,
  },
  preview: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  ingredientActions: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  actions: {
    gap: spacing.sm,
  },
});
