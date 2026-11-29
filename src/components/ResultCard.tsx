import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { AllergenChipId, RankedProduct } from '../types';
import { formatAdditiveTag, highlightIngredients } from '../lib/dietary';
import { Badge } from './Badge';
import { useThemeColors } from '../hooks/useThemeColors';
import { theme } from '../theme';

interface ResultCardProps {
  ranked: RankedProduct;
  index: number;
  hasUserAllergens: boolean;
  hasDietaryPreferences?: boolean;
  selectedAllergenChips?: AllergenChipId[];
  customAllergen?: string;
  calorieTarget: number;
  animateOnMount?: boolean;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  ranked,
  index,
  hasUserAllergens,
  hasDietaryPreferences = false,
  selectedAllergenChips = [],
  customAllergen,
  calorieTarget,
  animateOnMount = true,
}) => {
  const { colors } = useThemeColors();
  const reducedMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  const {
    product,
    verdict,
    verdictReasons,
    basis,
    caloriesForBasis,
    macrosForBasis,
    deviation,
    isBestFit,
  } = ranked;

  const isBlocked = verdict === 'blocked';
  const basisLabel = basis === 'serving' ? 'serving' : '100g';

  const deviationLabel = () => {
    if (!Number.isFinite(deviation) || typeof caloriesForBasis !== 'number') {
      return 'No calorie data for this basis';
    }
    const signedDiff = Math.round(caloriesForBasis - calorieTarget);
    if (signedDiff === 0) {
      return '0 kcal from target';
    }
    return signedDiff > 0
      ? `+${signedDiff} kcal from target`
      : `${signedDiff} kcal from target`;
  };

  const macroSummary = () => {
    if (!macrosForBasis) return null;
    const parts: string[] = [];
    if (typeof macrosForBasis.protein === 'number') {
      parts.push(`Protein ${Number(macrosForBasis.protein.toFixed(1))}g`);
    }
    if (typeof macrosForBasis.sugar === 'number') {
      parts.push(`Sugar ${Number(macrosForBasis.sugar.toFixed(1))}g`);
    }
    if (typeof macrosForBasis.fat === 'number') {
      parts.push(`Fat ${Number(macrosForBasis.fat.toFixed(1))}g`);
    }
    if (typeof macrosForBasis.salt === 'number') {
      parts.push(`Salt ${Number(macrosForBasis.salt.toFixed(2))}g`);
    }
    return parts.length > 0 ? parts.join(' · ') : null;
  };

  const macrosText = macroSummary();
  const ingredientSegments = product.ingredientsText
    ? highlightIngredients(
        product.ingredientsText,
        selectedAllergenChips,
        customAllergen
      )
    : [];

  const highlightStyle =
    verdict === 'caution'
      ? { backgroundColor: theme.colors.cautionBg, color: theme.colors.caution }
      : { backgroundColor: theme.colors.blockedBg, color: theme.colors.blocked };

  const hasBadges =
    Boolean(product.nutriScore) ||
    product.novaGroup === 4 ||
    hasUserAllergens ||
    hasDietaryPreferences;

  return (
    <Animated.View
      entering={
        reducedMotion || !animateOnMount
          ? undefined
          : FadeInUp.delay(Math.min(index * 60, 300)).duration(250)
      }
      style={styles.cardWrapper}
    >
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}, tap to ${
          expanded ? 'hide' : 'show'
        } ingredients and nutrition breakdown`}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isBestFit
              ? theme.colors.primary
              : isBlocked
              ? theme.colors.blocked
              : colors.border,
            borderWidth: isBestFit ? 2 : 1,
            opacity: isBlocked ? 0.65 : 1,
          },
        ]}
      >
        {/* Best fit banner */}
        {isBestFit && (
          <View style={styles.bestFitBanner}>
            <Text style={styles.bestFitBannerText}>★ BEST FIT</Text>
          </View>
        )}

        <View style={styles.contentRow}>
          {/* Product Image */}
          <View
            style={[styles.imageContainer, { backgroundColor: colors.surface }]}
          >
            {product.image ? (
              <Image
                source={{ uri: product.image }}
                style={styles.image}
                resizeMode="contain"
              />
            ) : (
              <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
                No img
              </Text>
            )}
          </View>

          {/* Info */}
          <View style={styles.detailsContainer}>
            <View style={styles.headerRow}>
              <Text
                style={[styles.name, { color: colors.text }]}
                numberOfLines={2}
              >
                {product.name}
              </Text>
            </View>

            {/* Calories and Basis */}
            <Text style={[styles.calories, { color: colors.textSecondary }]}>
              {typeof caloriesForBasis === 'number'
                ? `${Math.round(caloriesForBasis)} kcal / ${basisLabel}`
                : 'No calorie data for this basis'}
            </Text>

            {/* Deviation */}
            <Text
              style={[
                styles.deviation,
                {
                  color:
                    deviation === 0
                      ? theme.colors.primaryDark
                      : Number.isFinite(deviation)
                      ? colors.textMuted
                      : theme.colors.caution,
                },
              ]}
            >
              {deviationLabel()}
            </Text>

            {/* Compact Macro Summary */}
            {macrosText && (
              <Text
                style={[styles.macrosLine, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                {macrosText}
              </Text>
            )}
          </View>
        </View>

        {/* Badges: Nutri-Score, NOVA 4, Allergen, Dietary */}
        {hasBadges && (
          <View
            style={[styles.badgesRow, { borderTopColor: colors.border }]}
          >
            {product.nutriScore && (
              <Badge
                type="nutriScore"
                label={`Nutri-Score ${product.nutriScore.toUpperCase()}`}
              />
            )}

            {product.novaGroup === 4 && (
              <Badge type="nova4" label="NOVA 4 · Ultra-processed" />
            )}

            {hasUserAllergens && (
              <>
                {verdictReasons.blockedBy &&
                  verdictReasons.blockedBy.length > 0 && (
                    <Badge
                      type="blocked"
                      label={`Contains: ${verdictReasons.blockedBy.join(', ')}`}
                    />
                  )}
                {verdictReasons.tracesOf &&
                  verdictReasons.tracesOf.length > 0 && (
                    <Badge
                      type="caution"
                      label={`May contain: ${verdictReasons.tracesOf.join(', ')}`}
                    />
                  )}
                {verdictReasons.allergenDataUnavailable && (
                  <Badge type="caution" label="Allergen data unavailable" />
                )}
                {!verdictReasons.blockedBy &&
                  !verdictReasons.tracesOf &&
                  !verdictReasons.allergenDataUnavailable && (
                    <Badge type="safe" label="Allergen safe" />
                  )}
              </>
            )}

            {hasDietaryPreferences && (
              <>
                {verdictReasons.dietaryConflicts &&
                  verdictReasons.dietaryConflicts.length > 0 && (
                    <Badge
                      type="blocked"
                      label={verdictReasons.dietaryConflicts.join(' · ')}
                    />
                  )}
                {verdictReasons.dietaryUncertain &&
                  verdictReasons.dietaryUncertain.length > 0 && (
                    <Badge
                      type="caution"
                      label={verdictReasons.dietaryUncertain.join(' · ')}
                    />
                  )}
                {!verdictReasons.dietaryConflicts &&
                  !verdictReasons.dietaryUncertain && (
                    <Badge type="safe" label="Diet match" />
                  )}
              </>
            )}
          </View>
        )}

        {/* Expand Toggle Cue */}
        <Text style={[styles.expandHint, { color: theme.colors.primary }]}>
          {expanded
            ? 'Hide ingredients & additives ▴'
            : 'Tap for ingredients & additives ▾'}
        </Text>

        {/* Expandable Breakdown */}
        {expanded && (
          <View
            style={[
              styles.expandedSection,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.expandedHeading, { color: colors.text }]}>
              Ingredients
            </Text>
            {ingredientSegments.length > 0 ? (
              <Text style={[styles.ingredientsBody, { color: colors.textSecondary }]}>
                {ingredientSegments.map((seg, segIdx) =>
                  seg.highlighted ? (
                    <Text
                      key={segIdx}
                      style={[styles.highlightedWord, highlightStyle]}
                    >
                      {seg.text}
                    </Text>
                  ) : (
                    <Text key={segIdx}>{seg.text}</Text>
                  )
                )}
              </Text>
            ) : (
              <Text style={[styles.ingredientsEmpty, { color: colors.textMuted }]}>
                Ingredient list unavailable from Open Food Facts.
              </Text>
            )}

            {(typeof product.novaGroup === 'number' ||
              (product.additives && product.additives.length > 0)) && (
              <View style={styles.additivesBlock}>
                <Text style={[styles.expandedHeading, { color: colors.text }]}>
                  Processing & Additives
                </Text>
                {typeof product.novaGroup === 'number' && (
                  <Text
                    style={[styles.additiveMeta, { color: colors.textSecondary }]}
                  >
                    NOVA Group {product.novaGroup}
                    {product.novaGroup === 4
                      ? ' (Ultra-processed food)'
                      : product.novaGroup === 1
                      ? ' (Unprocessed or minimally processed)'
                      : ''}
                  </Text>
                )}
                {product.additives && product.additives.length > 0 ? (
                  <Text
                    style={[styles.additiveMeta, { color: colors.textSecondary }]}
                  >
                    Additives ({product.additives.length}):{' '}
                    {product.additives.map(formatAdditiveTag).join(', ')}
                  </Text>
                ) : (
                  <Text
                    style={[styles.additiveMeta, { color: colors.textMuted }]}
                  >
                    No additives listed.
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardWrapper: {
    marginBottom: theme.spacing.md,
  },
  card: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  bestFitBanner: {
    backgroundColor: theme.colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radii.xs,
    marginBottom: 8,
  },
  bestFitBannerText: {
    color: '#FFFFFF',
    fontSize: theme.fontSize.xs - 1,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  imageContainer: {
    width: 64,
    height: 64,
    borderRadius: theme.radii.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderText: {
    fontSize: theme.fontSize.xs - 2,
    fontWeight: '500',
  },
  detailsContainer: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  name: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
    flex: 1,
  },
  calories: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  deviation: {
    fontSize: theme.fontSize.xs,
    fontWeight: '500',
  },
  macrosLine: {
    fontSize: theme.fontSize.xs,
    marginTop: 4,
    fontWeight: '500',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  expandHint: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    marginTop: theme.spacing.sm,
  },
  expandedSection: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm + 4,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
  },
  expandedHeading: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
    marginBottom: 4,
  },
  ingredientsBody: {
    fontSize: theme.fontSize.xs,
    lineHeight: 18,
  },
  ingredientsEmpty: {
    fontSize: theme.fontSize.xs,
    fontStyle: 'italic',
  },
  highlightedWord: {
    fontWeight: '700',
    borderRadius: 3,
  },
  additivesBlock: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CBD5E1',
  },
  additiveMeta: {
    fontSize: theme.fontSize.xs,
    lineHeight: 17,
  },
});
