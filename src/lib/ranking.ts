import {
  Product,
  AllergenChipId,
  CalorieBasis,
  RankedProduct,
  AllergenVerdict,
  DietaryPreferenceId,
  MacroGoal,
  MacrosSnapshot,
} from '../types';
import { matchesAllergens } from './allergens';
import { evaluateDietary } from './dietary';

export type RankingOptions = {
  calorieTarget: number;
  selectedAllergenChips: AllergenChipId[];
  customAllergen?: string;
  dietaryPreferences?: DietaryPreferenceId[];
  macroGoal?: MacroGoal;
  basisOverride?: CalorieBasis;
};

/**
 * Determines default calorie basis:
 * "serving" if EVERY product has kcalPerServing, otherwise "100g".
 */
export function determineDefaultBasis(products: Product[]): CalorieBasis {
  if (products.length === 0) return 'serving';
  const everyHasServing = products.every(
    (p) => typeof p.kcalPerServing === 'number' && !isNaN(p.kcalPerServing)
  );
  return everyHasServing ? 'serving' : '100g';
}

/**
 * Determines the allergen verdict for a product.
 * Verdict rules (only when the user selected at least one allergen):
 * - blocked: any selected allergen appears in allergens.
 * - caution: not blocked, but a selected allergen appears in traces ("May contain"),
 *            OR allergenDataKnown is false (data unavailable).
 * - safe: otherwise.
 * If user selected no allergens, every product is safe.
 *
 * IMPORTANT: missing allergen data must NEVER be shown as safe or as "No allergen match".
 */
export function evaluateAllergens(
  product: Product,
  selectedAllergenChips: AllergenChipId[],
  customAllergen?: string
): {
  verdict: AllergenVerdict;
  blockedBy: string[];
  tracesOf: string[];
  allergenDataUnavailable: boolean;
} {
  const hasUserAllergens =
    selectedAllergenChips.length > 0 ||
    Boolean(customAllergen && customAllergen.trim().length > 0);

  if (!hasUserAllergens) {
    return {
      verdict: 'safe',
      blockedBy: [],
      tracesOf: [],
      allergenDataUnavailable: false,
    };
  }

  const blockedBy: string[] = [];
  const tracesOf: string[] = [];

  for (const tag of product.allergens) {
    const match = matchesAllergens(tag, selectedAllergenChips, customAllergen);
    if (match.matched && match.label && !blockedBy.includes(match.label)) {
      blockedBy.push(match.label);
    }
  }

  if (blockedBy.length > 0) {
    return {
      verdict: 'blocked',
      blockedBy,
      tracesOf: [],
      allergenDataUnavailable: false,
    };
  }

  for (const tag of product.traces) {
    const match = matchesAllergens(tag, selectedAllergenChips, customAllergen);
    if (match.matched && match.label && !tracesOf.includes(match.label)) {
      tracesOf.push(match.label);
    }
  }

  const allergenDataUnavailable = !product.allergenDataKnown;

  if (tracesOf.length > 0 || allergenDataUnavailable) {
    return {
      verdict: 'caution',
      blockedBy: [],
      tracesOf,
      allergenDataUnavailable,
    };
  }

  return {
    verdict: 'safe',
    blockedBy: [],
    tracesOf: [],
    allergenDataUnavailable: false,
  };
}

function extractMacrosForBasis(
  product: Product,
  basis: CalorieBasis
): MacrosSnapshot | undefined {
  const protein =
    basis === 'serving' ? product.proteinPerServing : product.proteinPer100g;
  const sugar =
    basis === 'serving' ? product.sugarPerServing : product.sugarPer100g;
  const fat = basis === 'serving' ? product.fatPerServing : product.fatPer100g;
  const salt =
    basis === 'serving' ? product.saltPerServing : product.saltPer100g;

  const snapshot: MacrosSnapshot = {};
  if (typeof protein === 'number' && !isNaN(protein)) snapshot.protein = protein;
  if (typeof sugar === 'number' && !isNaN(sugar)) snapshot.sugar = sugar;
  if (typeof fat === 'number' && !isNaN(fat)) snapshot.fat = fat;
  if (typeof salt === 'number' && !isNaN(salt)) snapshot.salt = salt;

  return Object.keys(snapshot).length > 0 ? snapshot : undefined;
}

function computeWeightedScore(
  deviation: number,
  macros: MacrosSnapshot | undefined,
  macroGoal: MacroGoal
): number {
  if (!Number.isFinite(deviation)) return Infinity;
  if (macroGoal === 'none' || !macros) return deviation;

  if (macroGoal === 'max_protein' && typeof macros.protein === 'number') {
    return deviation - macros.protein * 3;
  }
  if (macroGoal === 'min_sugar' && typeof macros.sugar === 'number') {
    return deviation + macros.sugar * 4;
  }
  if (macroGoal === 'min_salt' && typeof macros.salt === 'number') {
    return deviation + macros.salt * 40;
  }

  return deviation;
}

/**
 * Pure function to rank products based on user criteria.
 */
export function rankProducts(
  products: Product[],
  options: RankingOptions
): { rankedProducts: RankedProduct[]; chosenBasis: CalorieBasis } {
  const chosenBasis =
    options.basisOverride || determineDefaultBasis(products);
  const dietaryPreferences = options.dietaryPreferences || [];
  const macroGoal: MacroGoal = options.macroGoal || 'none';

  const evaluated = products.map((product) => {
    const allergenEval = evaluateAllergens(
      product,
      options.selectedAllergenChips,
      options.customAllergen
    );

    const { dietaryConflicts, dietaryUncertain } = evaluateDietary(
      product,
      dietaryPreferences
    );

    let verdict: AllergenVerdict = allergenEval.verdict;
    if (dietaryConflicts.length > 0) {
      verdict = 'blocked';
    } else if (verdict === 'safe' && dietaryUncertain.length > 0) {
      verdict = 'caution';
    }

    const kcal =
      chosenBasis === 'serving'
        ? product.kcalPerServing
        : product.kcalPer100g;

    const hasKcal = typeof kcal === 'number' && !isNaN(kcal);
    const deviation = hasKcal
      ? Math.abs(kcal - options.calorieTarget)
      : Infinity;

    const macrosForBasis = extractMacrosForBasis(product, chosenBasis);

    return {
      product,
      verdict,
      verdictReasons: {
        blockedBy:
          allergenEval.blockedBy.length > 0
            ? allergenEval.blockedBy
            : undefined,
        tracesOf:
          allergenEval.tracesOf.length > 0
            ? allergenEval.tracesOf
            : undefined,
        allergenDataUnavailable: allergenEval.allergenDataUnavailable
          ? true
          : undefined,
        dietaryConflicts:
          dietaryConflicts.length > 0 ? dietaryConflicts : undefined,
        dietaryUncertain:
          dietaryUncertain.length > 0 ? dietaryUncertain : undefined,
      },
      basis: chosenBasis,
      caloriesForBasis: hasKcal ? kcal : undefined,
      macrosForBasis,
      deviation,
      isBestFit: false,
    };
  });

  const verdictRank: Record<AllergenVerdict, number> = {
    safe: 1,
    caution: 2,
    blocked: 3,
  };

  const nutriScoreRank = (grade?: string): number => {
    if (!grade) return 99;
    const lower = grade.toLowerCase();
    const map: Record<string, number> = { a: 1, b: 2, c: 3, d: 4, e: 5 };
    return map[lower] ?? 99;
  };

  evaluated.sort((a, b) => {
    // 1. Verdict group
    if (verdictRank[a.verdict] !== verdictRank[b.verdict]) {
      return verdictRank[a.verdict] - verdictRank[b.verdict];
    }

    // 2. Calorie deviation (weighted by secondary macro goal when selected)
    const scoreA = computeWeightedScore(a.deviation, a.macrosForBasis, macroGoal);
    const scoreB = computeWeightedScore(b.deviation, b.macrosForBasis, macroGoal);
    if (scoreA !== scoreB) {
      return scoreA - scoreB;
    }

    if (a.deviation !== b.deviation) {
      return a.deviation - b.deviation;
    }

    // 3. Nutri-Score
    const nutria = nutriScoreRank(a.product.nutriScore);
    const nutrib = nutriScoreRank(b.product.nutriScore);
    if (nutria !== nutrib) {
      return nutria - nutrib;
    }

    // 4. Name alphabetical
    return a.product.name.localeCompare(b.product.name);
  });

  // "Best fit" goes to the first item only if its verdict is safe and its deviation is finite.
  if (
    evaluated.length > 0 &&
    evaluated[0].verdict === 'safe' &&
    Number.isFinite(evaluated[0].deviation)
  ) {
    evaluated[0].isBestFit = true;
  }

  return { rankedProducts: evaluated, chosenBasis };
}
