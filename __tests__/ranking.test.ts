import { Product } from '../src/types';
import { rankProducts, determineDefaultBasis } from '../src/lib/ranking';
import { matchesAllergens } from '../src/lib/allergens';

describe('Ranking and Allergen Logic', () => {
  const baseProduct: Product = {
    barcode: '001',
    name: 'Standard Bar',
    kcalPerServing: 200,
    kcalPer100g: 400,
    allergens: ['en:milk'],
    traces: [],
    allergenDataKnown: true,
    nutriScore: 'b',
  };

  test('1. A blocked product (allergen conflict) ranks last and never gets Best fit', () => {
    const p1: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Dairy Milk',
      allergens: ['en:milk'],
      kcalPerServing: 250, // exact target
    };
    const p2: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Safe Bar',
      allergens: ['en:soybeans'],
      kcalPerServing: 300, // 50 off
    };

    const { rankedProducts } = rankProducts([p1, p2], {
      calorieTarget: 250,
      selectedAllergenChips: ['milk'],
    });

    expect(rankedProducts[0].product.name).toBe('Safe Bar');
    expect(rankedProducts[0].isBestFit).toBe(true);
    expect(rankedProducts[1].product.name).toBe('Dairy Milk');
    expect(rankedProducts[1].verdict).toBe('blocked');
    expect(rankedProducts[1].isBestFit).toBe(false);
  });

  test('2. No allergens selected: nothing is blocked or cautioned', () => {
    const p1: Product = {
      ...baseProduct,
      barcode: '1',
      allergens: ['en:milk'],
      traces: ['en:gluten'],
      allergenDataKnown: false,
    };

    const { rankedProducts } = rankProducts([p1], {
      calorieTarget: 200,
      selectedAllergenChips: [],
    });

    expect(rankedProducts[0].verdict).toBe('safe');
    expect(rankedProducts[0].isBestFit).toBe(true);
  });

  test('3. Traces match produces caution and ranks below safe products', () => {
    const pSafe: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Safe Item',
      allergens: [],
      traces: [],
      allergenDataKnown: true,
      kcalPerServing: 280, // 80 off
    };
    const pCaution: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Caution Item',
      allergens: [],
      traces: ['en:peanuts'],
      allergenDataKnown: true,
      kcalPerServing: 200, // exact target!
    };

    const { rankedProducts } = rankProducts([pSafe, pCaution], {
      calorieTarget: 200,
      selectedAllergenChips: ['peanuts'],
    });

    expect(rankedProducts[0].product.name).toBe('Safe Item');
    expect(rankedProducts[0].verdict).toBe('safe');
    expect(rankedProducts[0].isBestFit).toBe(true);

    expect(rankedProducts[1].product.name).toBe('Caution Item');
    expect(rankedProducts[1].verdict).toBe('caution');
    expect(rankedProducts[1].isBestFit).toBe(false);
  });

  test('4. allergenDataKnown === false with allergens selected produces caution, never safe', () => {
    const pUnknown: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Unknown Allergen Bar',
      allergens: [],
      traces: [],
      allergenDataKnown: false,
      kcalPerServing: 200,
    };

    const { rankedProducts } = rankProducts([pUnknown], {
      calorieTarget: 200,
      selectedAllergenChips: ['gluten'],
    });

    expect(rankedProducts[0].verdict).toBe('caution');
    expect(rankedProducts[0].verdictReasons.allergenDataUnavailable).toBe(true);
    expect(rankedProducts[0].isBestFit).toBe(false); // Only safe products can be best fit
  });

  test('5. Missing calorie data for the chosen basis ranks last in its group', () => {
    const pWithCal: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'With Calories',
      allergens: [],
      allergenDataKnown: true,
      kcalPerServing: 350,
      kcalPer100g: 350,
    };
    const pWithoutCal: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Without Calories',
      allergens: [],
      allergenDataKnown: true,
      kcalPerServing: undefined,
      kcalPer100g: 300,
    };

    // Override basis to 'serving'
    const { rankedProducts } = rankProducts([pWithoutCal, pWithCal], {
      calorieTarget: 200,
      selectedAllergenChips: [],
      basisOverride: 'serving',
    });

    expect(rankedProducts[0].product.name).toBe('With Calories');
    expect(rankedProducts[0].deviation).toBe(150);
    expect(rankedProducts[1].product.name).toBe('Without Calories');
    expect(rankedProducts[1].deviation).toBe(Infinity);
  });

  test('6. Equal deviation falls back to Nutri-Score, then name', () => {
    const pScoreC: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Alpha C',
      kcalPerServing: 200,
      nutriScore: 'c',
      allergens: [],
      allergenDataKnown: true,
    };
    const pScoreA: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Beta A',
      kcalPerServing: 200,
      nutriScore: 'a',
      allergens: [],
      allergenDataKnown: true,
    };
    const pScoreANameA: Product = {
      ...baseProduct,
      barcode: '3',
      name: 'Alpha A',
      kcalPerServing: 200,
      nutriScore: 'a',
      allergens: [],
      allergenDataKnown: true,
    };

    const { rankedProducts } = rankProducts([pScoreC, pScoreA, pScoreANameA], {
      calorieTarget: 200,
      selectedAllergenChips: [],
    });

    // Score A comes before Score C. Between Alpha A and Beta A, Alpha A wins on name.
    expect(rankedProducts[0].product.name).toBe('Alpha A');
    expect(rankedProducts[1].product.name).toBe('Beta A');
    expect(rankedProducts[2].product.name).toBe('Alpha C');
  });

  test('7. Basis defaults to serving only when every product has serving kcal', () => {
    const p1: Product = {
      ...baseProduct,
      barcode: '1',
      kcalPerServing: 150,
      kcalPer100g: 300,
    };
    const p2: Product = {
      ...baseProduct,
      barcode: '2',
      kcalPerServing: 250,
      kcalPer100g: 400,
    };
    expect(determineDefaultBasis([p1, p2])).toBe('serving');

    const p3MissingServing: Product = {
      ...baseProduct,
      barcode: '3',
      kcalPerServing: undefined,
      kcalPer100g: 500,
    };
    expect(determineDefaultBasis([p1, p2, p3MissingServing])).toBe('100g');
  });

  test('8. Shellfish chip matches both crustaceans and molluscs', () => {
    const matchCrustaceans = matchesAllergens('en:crustaceans', ['shellfish']);
    expect(matchCrustaceans.matched).toBe(true);
    expect(matchCrustaceans.label).toBe('Shellfish');

    const matchMolluscs = matchesAllergens('en:molluscs', ['shellfish']);
    expect(matchMolluscs.matched).toBe(true);
    expect(matchMolluscs.label).toBe('Shellfish');

    const matchFish = matchesAllergens('en:fish', ['shellfish']);
    expect(matchFish.matched).toBe(false);
  });

  test('9. Custom allergen "egg" matches "en:eggs"', () => {
    const match = matchesAllergens('en:eggs', [], 'egg');
    expect(match.matched).toBe(true);

    const matchPluralInput = matchesAllergens('en:eggs', [], 'eggs');
    expect(matchPluralInput.matched).toBe(true);

    const noMatch = matchesAllergens('en:milk', [], 'egg');
    expect(noMatch.matched).toBe(false);
  });
});
