import { guessIngredientCategory } from '@/constants/ingredientKnowledge';
import { nowISO } from '@/database/repository';
import { ingredientRepository } from '@/services/repositories';

/**
 * Ingredients made from recipes used to land in "Ostalo", which broke the store order.
 * Gives them the category their name implies; anything else is left alone.
 */
export async function recategorizeIngredients(): Promise<number> {
  const rows = await ingredientRepository.findManyWhere('category = ?', ['Ostalo']);
  let changed = 0;
  for (const ingredient of rows) {
    const category = guessIngredientCategory(ingredient.name);
    if (!category || category === 'Ostalo') continue;
    await ingredientRepository.update({ ...ingredient, category, updatedAt: nowISO() });
    changed += 1;
  }
  return changed;
}
