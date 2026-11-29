import {
  AllergenChipId,
  DietaryPreferenceId,
  MacroGoal,
  Product,
} from '../types';
import { normalizeCustomAllergen } from './allergens';

export type DietaryPreferenceDef = {
  id: DietaryPreferenceId;
  label: string;
};

export const DIETARY_PREFERENCES: DietaryPreferenceDef[] = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'halal', label: 'Halal' },
  { id: 'kosher', label: 'Kosher' },
  { id: 'palm_oil_free', label: 'Palm-oil free' },
];

export type MacroGoalDef = {
  id: MacroGoal;
  label: string;
};

export const MACRO_GOALS: MacroGoalDef[] = [
  { id: 'none', label: 'Calories only' },
  { id: 'max_protein', label: 'Maximize protein' },
  { id: 'min_sugar', label: 'Minimize sugar' },
  { id: 'min_salt', label: 'Minimize salt' },
];

export function evaluateDietary(
  product: Product,
  selectedDietary: DietaryPreferenceId[] = []
): {
  dietaryConflicts: string[];
  dietaryUncertain: string[];
} {
  if (!selectedDietary || selectedDietary.length === 0) {
    return { dietaryConflicts: [], dietaryUncertain: [] };
  }

  const labels = (product.labelsTags || []).map((t) => t.toLowerCase());
  const analysis = (product.ingredientsAnalysisTags || []).map((t) =>
    t.toLowerCase()
  );

  const dietaryConflicts: string[] = [];
  const dietaryUncertain: string[] = [];

  for (const pref of selectedDietary) {
    if (pref === 'vegan') {
      if (analysis.includes('en:non-vegan')) {
        dietaryConflicts.push('Not Vegan');
      } else if (analysis.includes('en:vegan') || labels.includes('en:vegan')) {
        // Verified vegan
      } else {
        dietaryUncertain.push('Vegan status unknown');
      }
    } else if (pref === 'vegetarian') {
      if (analysis.includes('en:non-vegetarian')) {
        dietaryConflicts.push('Not Vegetarian');
      } else if (
        analysis.includes('en:vegetarian') ||
        analysis.includes('en:vegan') ||
        labels.includes('en:vegetarian') ||
        labels.includes('en:vegan')
      ) {
        // Verified vegetarian
      } else {
        dietaryUncertain.push('Vegetarian status unknown');
      }
    } else if (pref === 'palm_oil_free') {
      if (analysis.includes('en:palm-oil')) {
        dietaryConflicts.push('Contains palm oil');
      } else if (
        analysis.includes('en:palm-oil-free') ||
        labels.includes('en:palm-oil-free')
      ) {
        // Verified palm-oil free
      } else {
        dietaryUncertain.push('Palm-oil status unknown');
      }
    } else if (pref === 'halal') {
      const hasHalal = labels.some((t) => t.includes('halal'));
      if (!hasHalal) {
        dietaryUncertain.push('No Halal label');
      }
    } else if (pref === 'kosher') {
      const hasKosher = labels.some((t) => t.includes('kosher'));
      if (!hasKosher) {
        dietaryUncertain.push('No Kosher label');
      }
    }
  }

  return { dietaryConflicts, dietaryUncertain };
}

const ALLERGEN_KEYWORDS: Record<AllergenChipId, string[]> = {
  milk: ['milk', 'dairy', 'lactose', 'whey', 'casein', 'butter', 'cream', 'cheese'],
  eggs: ['egg', 'eggs', 'albumen', 'mayonnaise'],
  peanuts: ['peanut', 'peanuts', 'arachis', 'groundnut'],
  tree_nuts: [
    'almond',
    'almonds',
    'hazelnut',
    'hazelnuts',
    'walnut',
    'walnuts',
    'cashew',
    'cashews',
    'pecan',
    'pecans',
    'pistachio',
    'pistachios',
    'macadamia',
    'brazil nut',
    'tree nut',
    'tree nuts',
  ],
  gluten: ['gluten', 'wheat', 'barley', 'rye', 'spelt', 'kamut', 'malt'],
  soy: ['soy', 'soya', 'soybean', 'soybeans', 'edamame', 'tofu', 'lecithin'],
  fish: ['fish', 'salmon', 'tuna', 'cod', 'anchovy', 'anchovies', 'sardine'],
  shellfish: [
    'shellfish',
    'shrimp',
    'prawn',
    'prawns',
    'crab',
    'lobster',
    'crustacean',
    'crustaceans',
    'mollusc',
    'molluscs',
    'clam',
    'mussel',
    'oyster',
    'squid',
  ],
  sesame: ['sesame', 'tahini'],
};

export type IngredientSegment = {
  text: string;
  highlighted: boolean;
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Splits ingredientsText into plain and highlighted segments matching the user's
 * selected allergen chips and custom allergen.
 */
export function highlightIngredients(
  ingredientsText: string,
  selectedChips: AllergenChipId[] = [],
  customAllergen?: string
): IngredientSegment[] {
  if (!ingredientsText) return [];

  const terms: string[] = [];
  for (const chip of selectedChips) {
    const kws = ALLERGEN_KEYWORDS[chip];
    if (kws) terms.push(...kws);
  }

  if (customAllergen && customAllergen.trim().length > 0) {
    const cleaned = normalizeCustomAllergen(customAllergen);
    if (cleaned.length > 0) {
      terms.push(cleaned);
      terms.push(`${cleaned}s`);
    }
  }

  const uniqueTerms = Array.from(new Set(terms)).filter((t) => t.length >= 2);
  if (uniqueTerms.length === 0) {
    return [{ text: ingredientsText, highlighted: false }];
  }

  // Sort longer phrases first so multi-word matches take precedence
  uniqueTerms.sort((a, b) => b.length - a.length);

  const pattern = new RegExp(
    `\\b(${uniqueTerms.map(escapeRegExp).join('|')})\\b`,
    'gi'
  );

  const segments: IngredientSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(ingredientsText)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: ingredientsText.slice(lastIndex, match.index),
        highlighted: false,
      });
    }
    segments.push({
      text: match[0],
      highlighted: true,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < ingredientsText.length) {
    segments.push({
      text: ingredientsText.slice(lastIndex),
      highlighted: false,
    });
  }

  return segments.length > 0
    ? segments
    : [{ text: ingredientsText, highlighted: false }];
}

export function formatAdditiveTag(tag: string): string {
  const stripped = tag.startsWith('en:') ? tag.slice(3) : tag;
  return stripped.toUpperCase();
}
