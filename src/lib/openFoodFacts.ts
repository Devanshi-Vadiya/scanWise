import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product } from '../types';

export class ProductNotFoundError extends Error {
  constructor(message: string = 'Product not found') {
    super(message);
    this.name = 'ProductNotFoundError';
  }
}

export class NetworkError extends Error {
  constructor(message: string = 'Network error or request timed out') {
    super(message);
    this.name = 'NetworkError';
  }
}

const CACHE_PREFIX = 'product:v2:';
const TIMEOUT_MS = 10000;
const USER_AGENT = 'BarcodeCompare/1.0 (devanshi.vadiya@example.com)';

function parseNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = parseFloat(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}

/**
 * Normalizes Open Food Facts response into Product model.
 * A product is valid only if status === 1 AND product_name is non-empty.
 */
function parseProduct(code: string, data: any): Product {
  if (data?.status !== 1 || !data?.product) {
    throw new ProductNotFoundError(`Product with barcode ${code} was not found.`);
  }

  const p = data.product;
  const name = (p.product_name || p.product_name_en || '').trim();
  if (!name) {
    throw new ProductNotFoundError(`Product name is missing for barcode ${code}.`);
  }

  const allergensTags: string[] = Array.isArray(p.allergens_tags)
    ? p.allergens_tags
    : [];
  const tracesTags: string[] = Array.isArray(p.traces_tags) ? p.traces_tags : [];
  const labelsTags: string[] = Array.isArray(p.labels_tags)
    ? p.labels_tags
    : [];
  const ingredientsAnalysisTags: string[] = Array.isArray(
    p.ingredients_analysis_tags
  )
    ? p.ingredients_analysis_tags
    : [];
  const additivesTags: string[] = Array.isArray(p.additives_tags)
    ? p.additives_tags
    : [];

  const nutriments = p.nutriments || {};
  const novaGroup = parseNumber(p.nova_group);
  const rawIngredients =
    (typeof p.ingredients_text_en === 'string' && p.ingredients_text_en.trim()) ||
    (typeof p.ingredients_text === 'string' && p.ingredients_text.trim()) ||
    undefined;

  // allergenDataKnown is true only if allergens_tags is a non-empty array
  const allergenDataKnown = allergensTags.length > 0;

  return {
    barcode: code,
    name,
    image: p.image_front_small_url || undefined,
    kcalPerServing: parseNumber(nutriments['energy-kcal_serving']),
    kcalPer100g: parseNumber(nutriments['energy-kcal_100g']),
    proteinPerServing: parseNumber(nutriments['proteins_serving']),
    proteinPer100g: parseNumber(nutriments['proteins_100g']),
    sugarPerServing: parseNumber(nutriments['sugars_serving']),
    sugarPer100g: parseNumber(nutriments['sugars_100g']),
    fatPerServing: parseNumber(nutriments['fat_serving']),
    fatPer100g: parseNumber(nutriments['fat_100g']),
    saltPerServing: parseNumber(nutriments['salt_serving']),
    saltPer100g: parseNumber(nutriments['salt_100g']),
    servingSize: p.serving_size || undefined,
    allergens: allergensTags,
    traces: tracesTags,
    allergenDataKnown,
    nutriScore: p.nutriscore_grade || undefined,
    labelsTags: labelsTags.length > 0 ? labelsTags : undefined,
    ingredientsAnalysisTags:
      ingredientsAnalysisTags.length > 0 ? ingredientsAnalysisTags : undefined,
    ingredientsText: rawIngredients,
    novaGroup:
      typeof novaGroup === 'number' && novaGroup >= 1 && novaGroup <= 4
        ? novaGroup
        : undefined,
    additives: additivesTags.length > 0 ? additivesTags : undefined,
  };
}

/**
 * Fetches product from Open Food Facts API with caching in AsyncStorage.
 * Cache key: product:v2:{barcode}
 * Checks cache first. Never caches failures.
 */
export async function fetchProduct(barcode: string): Promise<Product> {
  const cleanBarcode = barcode.trim();
  const cacheKey = `${CACHE_PREFIX}${cleanBarcode}`;

  // 1. Check cache first
  try {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      const parsed: Product = JSON.parse(cached);
      return parsed;
    }
  } catch (err) {
    console.warn('AsyncStorage cache read error:', err);
  }

  // 2. Fetch from Open Food Facts
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const fields = [
    'code',
    'product_name',
    'image_front_small_url',
    'nutriments',
    'serving_size',
    'allergens_tags',
    'traces_tags',
    'nutriscore_grade',
    'labels_tags',
    'ingredients_analysis_tags',
    'ingredients_text',
    'ingredients_text_en',
    'nova_group',
    'additives_tags',
  ].join(',');

  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    cleanBarcode
  )}.json?fields=${fields}`;

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
      },
    });
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new NetworkError('Request timed out. Please check your connection.');
    }
    throw new NetworkError(err.message || 'No connection available.');
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new ProductNotFoundError(`Product not found (${cleanBarcode})`);
    }
    throw new Error(`Open Food Facts error: HTTP ${response.status}`);
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    throw new Error('Failed to parse response data.');
  }

  const product = parseProduct(cleanBarcode, data);

  // 3. Cache successful lookup
  try {
    await AsyncStorage.setItem(cacheKey, JSON.stringify(product));
  } catch (err) {
    console.warn('AsyncStorage cache write error:', err);
  }

  return product;
}
