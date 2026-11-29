import { create } from 'zustand';
import {
  Product,
  AllergenChipId,
  CompareSessionStep,
  DietaryPreferenceId,
  MacroGoal,
} from '../types';

export interface SessionState {
  calorieTarget: number;
  selectedAllergenChips: AllergenChipId[];
  customAllergen: string;
  dietaryPreferences: DietaryPreferenceId[];
  macroGoal: MacroGoal;
  scanned: Product[];
  step: CompareSessionStep;

  // Actions
  setCalorieTarget: (target: number) => void;
  toggleAllergen: (chipId: AllergenChipId) => void;
  setCustomAllergen: (text: string) => void;
  toggleDietaryPreference: (prefId: DietaryPreferenceId) => void;
  setMacroGoal: (goal: MacroGoal) => void;
  addProduct: (product: Product) => boolean;
  removeProduct: (barcode: string) => void;
  setStep: (step: CompareSessionStep) => void;
  reset: () => void;
}

const initialSessionState = {
  calorieTarget: 0,
  selectedAllergenChips: [] as AllergenChipId[],
  customAllergen: '',
  dietaryPreferences: [] as DietaryPreferenceId[],
  macroGoal: 'none' as MacroGoal,
  scanned: [] as Product[],
  step: 'setup' as CompareSessionStep,
};

export const useSessionStore = create<SessionState>((set, get) => ({
  ...initialSessionState,

  setCalorieTarget: (target: number) => set({ calorieTarget: target }),

  toggleAllergen: (chipId: AllergenChipId) => {
    const current = get().selectedAllergenChips;
    if (current.includes(chipId)) {
      set({ selectedAllergenChips: current.filter((id) => id !== chipId) });
    } else {
      set({ selectedAllergenChips: [...current, chipId] });
    }
  },

  setCustomAllergen: (text: string) => set({ customAllergen: text }),

  toggleDietaryPreference: (prefId: DietaryPreferenceId) => {
    const current = get().dietaryPreferences;
    if (current.includes(prefId)) {
      set({ dietaryPreferences: current.filter((id) => id !== prefId) });
    } else {
      set({ dietaryPreferences: [...current, prefId] });
    }
  },

  setMacroGoal: (goal: MacroGoal) => set({ macroGoal: goal }),

  addProduct: (product: Product): boolean => {
    const { scanned } = get();
    if (scanned.some((p) => p.barcode === product.barcode)) {
      return false;
    }
    set({ scanned: [product, ...scanned] });
    return true;
  },

  removeProduct: (barcode: string) => {
    set({ scanned: get().scanned.filter((p) => p.barcode !== barcode) });
  },

  setStep: (step: CompareSessionStep) => set({ step }),

  reset: () => set(initialSessionState),
}));
