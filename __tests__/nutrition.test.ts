import { Product } from '../src/types';
import { rankProducts } from '../src/lib/ranking';
import { formatAdditiveTag, highlightIngredients } from '../src/lib/dietary';

describe('Smarter Nutrition, Dietary & Ingredient Analysis', () => {
  const baseProduct: Product = {
    barcode: '001',
    name: 'Base Snack',
    kcalPerServing: 200,
    kcalPer100g: 400,
    proteinPerServing: 5,
    proteinPer100g: 10,
    sugarPerServing: 10,
    sugarPer100g: 20,
    fatPerServing: 6,
    fatPer100g: 12,
    saltPerServing: 0.5,
    saltPer100g: 1.0,
    allergens: [],
    traces: [],
    allergenDataKnown: true,
    nutriScore: 'b',
  };

  test('1. Maximize protein goal ranks higher-protein option above slightly closer calorie option', () => {
    const lowProtein: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Low Protein Bar',
      kcalPerServing: 198, // dev 2
      proteinPerServing: 3,
    };
    const highProtein: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'High Protein Bar',
      kcalPerServing: 210, // dev 10
      proteinPerServing: 18,
    };

    const { rankedProducts } = rankProducts([lowProtein, highProtein], {
      calorieTarget: 200,
      selectedAllergenChips: [],
      macroGoal: 'max_protein',
    });

    expect(rankedProducts[0].product.name).toBe('High Protein Bar');
    expect(rankedProducts[0].isBestFit).toBe(true);
    expect(rankedProducts[0].macrosForBasis?.protein).toBe(18);
  });

  test('2. Minimize sugar goal ranks low-sugar option first', () => {
    const sugary: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Sugary Bar',
      kcalPerServing: 200,
      sugarPerServing: 20,
    };
    const lowSugar: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Low Sugar Bar',
      kcalPerServing: 205,
      sugarPerServing: 2,
    };

    const { rankedProducts } = rankProducts([sugary, lowSugar], {
      calorieTarget: 200,
      selectedAllergenChips: [],
      macroGoal: 'min_sugar',
    });

    expect(rankedProducts[0].product.name).toBe('Low Sugar Bar');
  });

  test('3. Minimize salt goal ranks low-salt option first', () => {
    const salty: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Salty Crackers',
      kcalPerServing: 200,
      saltPerServing: 1.8,
    };
    const lowSalt: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Unsalted Crackers',
      kcalPerServing: 205,
      saltPerServing: 0.1,
    };

    const { rankedProducts } = rankProducts([salty, lowSalt], {
      calorieTarget: 200,
      selectedAllergenChips: [],
      macroGoal: 'min_salt',
    });

    expect(rankedProducts[0].product.name).toBe('Unsalted Crackers');
  });

  test('4. Vegan dietary preference blocks en:non-vegan and cautions when status is unknown', () => {
    const veganItem: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Oat Cookie',
      ingredientsAnalysisTags: ['en:vegan'],
    };
    const unknownItem: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Mystery Cookie',
      ingredientsAnalysisTags: [],
    };
    const nonVeganItem: Product = {
      ...baseProduct,
      barcode: '3',
      name: 'Butter Cookie',
      ingredientsAnalysisTags: ['en:non-vegan'],
    };

    const { rankedProducts } = rankProducts(
      [nonVeganItem, unknownItem, veganItem],
      {
        calorieTarget: 200,
        selectedAllergenChips: [],
        dietaryPreferences: ['vegan'],
      }
    );

    expect(rankedProducts[0].product.name).toBe('Oat Cookie');
    expect(rankedProducts[0].verdict).toBe('safe');
    expect(rankedProducts[0].isBestFit).toBe(true);

    expect(rankedProducts[1].product.name).toBe('Mystery Cookie');
    expect(rankedProducts[1].verdict).toBe('caution');
    expect(rankedProducts[1].verdictReasons.dietaryUncertain).toContain(
      'Vegan status unknown'
    );

    expect(rankedProducts[2].product.name).toBe('Butter Cookie');
    expect(rankedProducts[2].verdict).toBe('blocked');
    expect(rankedProducts[2].verdictReasons.dietaryConflicts).toContain(
      'Not Vegan'
    );
  });

  test('5. Palm-oil free and Halal dietary tags evaluate accurately', () => {
    const palmProduct: Product = {
      ...baseProduct,
      barcode: '1',
      name: 'Palm Spread',
      ingredientsAnalysisTags: ['en:palm-oil'],
      labelsTags: ['en:halal'],
    };
    const cleanProduct: Product = {
      ...baseProduct,
      barcode: '2',
      name: 'Pure Spread',
      ingredientsAnalysisTags: ['en:palm-oil-free'],
      labelsTags: ['en:halal'],
    };

    const { rankedProducts } = rankProducts([palmProduct, cleanProduct], {
      calorieTarget: 200,
      selectedAllergenChips: [],
      dietaryPreferences: ['palm_oil_free', 'halal'],
    });

    expect(rankedProducts[0].product.name).toBe('Pure Spread');
    expect(rankedProducts[0].verdict).toBe('safe');
    expect(rankedProducts[1].product.name).toBe('Palm Spread');
    expect(rankedProducts[1].verdict).toBe('blocked');
  });

  test('6. highlightIngredients highlights allergen triggers and custom allergen', () => {
    const segments = highlightIngredients(
      'Roasted peanuts, whey powder, cane sugar, mustard seed.',
      ['milk', 'peanuts'],
      'mustards'
    );

    const highlighted = segments
      .filter((s) => s.highlighted)
      .map((s) => s.text.toLowerCase());

    expect(highlighted).toEqual(['peanuts', 'whey', 'mustard']);
  });

  test('7. formatAdditiveTag strips en: prefix and uppercases code', () => {
    expect(formatAdditiveTag('en:e322i')).toBe('E322I');
    expect(formatAdditiveTag('e471')).toBe('E471');
  });
});
