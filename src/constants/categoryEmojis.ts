import type { DishType, IngredientCategory } from '@/constants/categories';

export const categoryEmojis: Record<IngredientCategory, string> = {
  Povrće: '🥦',
  Voće: '🍎',
  Meso: '🥩',
  'Mlečni proizvodi': '🧀',
  'Testenine i žitarice': '🌾',
  Konzervirano: '🥫',
  Začini: '🌿',
  Ostalo: '🧺',
};

export const dishEmojis: Record<DishType, string> = {
  Čorba: '🍲',
  Salata: '🥗',
  'Glavno jelo': '🍛',
  Prilog: '🍚',
  Pečivo: '🥐',
  Slatko: '🍰',
};
