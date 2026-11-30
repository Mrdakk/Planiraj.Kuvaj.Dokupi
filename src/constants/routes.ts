export const routes = {
  tabs: {
    plan: 'plan',
    recipes: 'recipes',
    shopping: 'shopping',
    kitchen: 'kitchen',
  },
  screens: {
    recipeDetail: 'recipes/[id]',
    recipeEdit: 'recipes/edit/[id]',
    recipeCreate: 'recipes/create',
    pantryItemDetail: 'pantry/[id]',
    mealDetail: 'meals/[id]',
    mealEdit: 'meals/edit/[id]',
    settings: 'settings',
  },
} as const;

export const tabLabels = {
  plan: 'Plan',
  recipes: 'Recepti',
  shopping: 'Kupovina',
  kitchen: 'Kuhinja',
} as const;
