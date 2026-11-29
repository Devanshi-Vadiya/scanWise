export type Product = {
  barcode: string;
  name: string;
  image?: string;
  kcalPerServing?: number; // nutriments["energy-kcal_serving"]
  kcalPer100g?: number; // nutriments["energy-kcal_100g"]
  proteinPerServing?: number; // nutriments["proteins_serving"]
  proteinPer100g?: number; // nutriments["proteins_100g"]
  sugarPerServing?: number; // nutriments["sugars_serving"]
  sugarPer100g?: number; // nutriments["sugars_100g"]
  fatPerServing?: number; // nutriments["fat_serving"]
  fatPer100g?: number; // nutriments["fat_100g"]
  saltPerServing?: number; // nutriments["salt_serving"]
  saltPer100g?: number; // nutriments["salt_100g"]
  servingSize?: string;
  allergens: string[]; // allergens_tags, e.g. "en:milk"
  traces: string[]; // traces_tags ("may contain")
  allergenDataKnown: boolean; // true only if allergens_tags is a non-empty array
  nutriScore?: string; // a-e
  labelsTags?: string[]; // labels_tags, e.g. "en:halal", "en:vegan"
  ingredientsAnalysisTags?: string[]; // ingredients_analysis_tags
  ingredientsText?: string;
  novaGroup?: number; // 1-4
  additives?: string[]; // additives_tags, e.g. "en:e322"
};

export type AllergenChipId =
  | 'milk'
  | 'eggs'
  | 'peanuts'
  | 'tree_nuts'
  | 'gluten'
  | 'soy'
  | 'fish'
  | 'shellfish'
  | 'sesame';

export type DietaryPreferenceId =
  | 'vegan'
  | 'vegetarian'
  | 'halal'
  | 'kosher'
  | 'palm_oil_free';

export type MacroGoal = 'none' | 'max_protein' | 'min_sugar' | 'min_salt';

export type AllergenVerdict = 'safe' | 'caution' | 'blocked';

export type CalorieBasis = 'serving' | '100g';

export type MacrosSnapshot = {
  protein?: number;
  sugar?: number;
  fat?: number;
  salt?: number;
};

export type RankedProduct = {
  product: Product;
  verdict: AllergenVerdict;
  verdictReasons: {
    blockedBy?: string[];
    tracesOf?: string[];
    allergenDataUnavailable?: boolean;
    dietaryConflicts?: string[];
    dietaryUncertain?: string[];
  };
  basis: CalorieBasis;
  caloriesForBasis?: number;
  macrosForBasis?: MacrosSnapshot;
  deviation: number; // |kcal - target|, Infinity if missing data
  isBestFit: boolean;
};

export type CompareSessionStep = 'setup' | 'scan' | 'results';

export type SavedSession = {
  id: string;
  createdAt: number;
  calorieTarget: number;
  selectedAllergenChips: AllergenChipId[];
  customAllergen?: string;
  dietaryPreferences?: DietaryPreferenceId[];
  macroGoal?: MacroGoal;
  products: Product[];
  rankedResults: RankedProduct[];
  chosenBasis: CalorieBasis;
};

export type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  createdAt?: string;
};

export type AuthResponse = {
  token: string;
  user: AuthUser;
};

export type DashboardStats = {
  totalSessions: number;
  totalProductsScanned: number;
  safeCount: number;
  cautionCount: number;
  blockedCount: number;
};

export type DashboardResponse = {
  stats: DashboardStats;
  recentSessions: SavedSession[];
};

export type SaveSessionPayload = Omit<SavedSession, 'id' | 'createdAt'>;
