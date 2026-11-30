import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mealTypes, type MealType } from '@/constants/categories';

export interface Preferences {
  /** People at the table: servings a new meal starts with. */
  servings: number;
  /** Meal types that get an empty slot on every coming day of the plan. */
  plannedTypes: MealType[];
  /** Evening reminder about tomorrow's meals. */
  remindMeals: boolean;
  /** Weekly reminder to check the kitchen. */
  remindKitchen: boolean;
  /** Ingredient pairs the user said are not the same. */
  differentPairs: string[];
  setServings: (value: number) => void;
  togglePlannedType: (type: MealType) => void;
  setRemindMeals: (value: boolean) => void;
  setRemindKitchen: (value: boolean) => void;
  markDifferent: (pairKey: string) => void;
}

/** Kept on this phone: each family member may plan and be reminded differently. */
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      servings: 4,
      plannedTypes: ['Ručak', 'Večera'],
      remindMeals: false,
      remindKitchen: false,
      differentPairs: [],
      setServings: (value) => set({ servings: Math.min(20, Math.max(1, value)) }),
      togglePlannedType: (type) =>
        set((state) => ({
          plannedTypes: mealTypes.filter((item) =>
            item === type ? !state.plannedTypes.includes(type) : state.plannedTypes.includes(item)
          ),
        })),
      setRemindMeals: (value) => set({ remindMeals: value }),
      setRemindKitchen: (value) => set({ remindKitchen: value }),
      markDifferent: (pairKey) =>
        set((state) => ({ differentPairs: [...new Set([...state.differentPairs, pairKey])] })),
    }),
    { name: 'pkd-preferences', storage: createJSONStorage(() => AsyncStorage) }
  )
);
