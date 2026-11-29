import { AllergenChipId } from '../types';

export type AllergenChipDef = {
  id: AllergenChipId;
  label: string;
  tags: string[];
};

export const ALLERGEN_CHIPS: AllergenChipDef[] = [
  { id: 'milk', label: 'Milk', tags: ['en:milk'] },
  { id: 'eggs', label: 'Eggs', tags: ['en:eggs'] },
  { id: 'peanuts', label: 'Peanuts', tags: ['en:peanuts'] },
  { id: 'tree_nuts', label: 'Tree nuts', tags: ['en:nuts'] },
  { id: 'gluten', label: 'Gluten', tags: ['en:gluten'] },
  { id: 'soy', label: 'Soy', tags: ['en:soybeans'] },
  { id: 'fish', label: 'Fish', tags: ['en:fish'] },
  { id: 'shellfish', label: 'Shellfish', tags: ['en:crustaceans', 'en:molluscs'] },
  { id: 'sesame', label: 'Sesame', tags: ['en:sesame-seeds'] },
];

/**
 * Normalizes custom allergen text:
 * lowercase, trim, and strip a trailing "s".
 */
export function normalizeCustomAllergen(input: string): string {
  let cleaned = input.toLowerCase().trim();
  if (cleaned.endsWith('s') && cleaned.length > 1) {
    cleaned = cleaned.slice(0, -1);
  }
  return cleaned;
}

/**
 * Checks if a given tag matches the selected allergens or custom allergen.
 */
export function matchesAllergens(
  tag: string,
  selectedChipIds: AllergenChipId[],
  customAllergen?: string
): { matched: boolean; label?: string } {
  // Check chip tags
  for (const chipId of selectedChipIds) {
    const chipDef = ALLERGEN_CHIPS.find((c) => c.id === chipId);
    if (chipDef && chipDef.tags.includes(tag)) {
      return { matched: true, label: chipDef.label };
    }
  }

  // Check custom allergen: match as substring against the tag name after "en:" prefix
  if (customAllergen) {
    const normalized = normalizeCustomAllergen(customAllergen);
    if (normalized.length > 0) {
      const strippedTag = tag.startsWith('en:') ? tag.slice(3) : tag;
      if (strippedTag.toLowerCase().includes(normalized)) {
        return { matched: true, label: customAllergen.trim() };
      }
    }
  }

  return { matched: false };
}
