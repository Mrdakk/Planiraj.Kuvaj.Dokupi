import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonList } from '@/components/ui/SkeletonList';
import { colors } from '@/constants/theme';
import { useRecipes } from '@/hooks/useRecipes';
import { RecipeBrowseList } from '@/features/recipes/RecipeBrowseList';
import { NewRecipeSheet } from '@/features/recipes/NewRecipeSheet';

export default function RecipesScreen() {
  const { data: recipes, isLoading } = useRecipes();
  const [newOpen, setNewOpen] = useState(false);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Recepti" onAdd={() => setNewOpen(true)} addLabel="Novi recept" />
      {isLoading ? (
        <SkeletonList />
      ) : (
        <RecipeBrowseList
          recipes={recipes ?? []}
          emptyTitle="Još nemaš recepata"
          emptyMessage="Nalepi link recepta sa sajta ili TikToka, ili ga upiši ručno."
          emptyActionTitle="Dodaj recept"
          onEmptyAction={() => setNewOpen(true)}
        />
      )}
      <NewRecipeSheet visible={newOpen} onClose={() => setNewOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
