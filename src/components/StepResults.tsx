import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSessionStore } from '../store/session';
import { useHistoryStore } from '../store/history';
import { rankProducts } from '../lib/ranking';
import { ALLERGEN_CHIPS } from '../lib/allergens';
import { DIETARY_PREFERENCES, MACRO_GOALS } from '../lib/dietary';
import { CalorieBasis, SaveSessionPayload } from '../types';
import { ResultCard } from './ResultCard';
import { Button } from './Button';
import { useThemeColors } from '../hooks/useThemeColors';
import { theme } from '../theme';

interface StepResultsProps {
  onDone: () => void;
  onBackToScan: () => void;
}

export const StepResults: React.FC<StepResultsProps> = ({
  onDone,
  onBackToScan,
}) => {
  const { colors } = useThemeColors();
  const {
    calorieTarget,
    selectedAllergenChips,
    customAllergen,
    dietaryPreferences,
    macroGoal,
    scanned,
  } = useSessionStore();

  const { saveSession, isSaving } = useHistoryStore();

  const [basisOverride, setBasisOverride] = useState<CalorieBasis | undefined>(
    undefined
  );
  const [savedToast, setSavedToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const isFirstRenderRef = useRef(true);
  const shouldAnimateCards = isFirstRenderRef.current;
  isFirstRenderRef.current = false;

  const { rankedProducts, chosenBasis } = rankProducts(scanned, {
    calorieTarget,
    selectedAllergenChips,
    customAllergen,
    dietaryPreferences,
    macroGoal,
    basisOverride,
  });

  const hasUserAllergens =
    selectedAllergenChips.length > 0 ||
    Boolean(customAllergen && customAllergen.trim().length > 0);

  const hasDietaryPreferences = dietaryPreferences.length > 0;

  const allergenSummary = () => {
    if (!hasUserAllergens) return 'Avoiding: none';
    const names = selectedAllergenChips.map(
      (id) => ALLERGEN_CHIPS.find((c) => c.id === id)?.label || id
    );
    if (customAllergen && customAllergen.trim()) {
      names.push(customAllergen.trim());
    }
    return `Avoiding: ${names.join(', ')}`;
  };

  const dietarySummary = () => {
    if (!hasDietaryPreferences) return null;
    const names = dietaryPreferences.map(
      (id) => DIETARY_PREFERENCES.find((p) => p.id === id)?.label || id
    );
    return `Diet: ${names.join(', ')}`;
  };

  const goalSummary = () => {
    if (!macroGoal || macroGoal === 'none') return null;
    const label = MACRO_GOALS.find((g) => g.id === macroGoal)?.label;
    return label ? `Goal: ${label}` : null;
  };

  const handleSaveToHistory = async () => {
    if (savedToast || isSaving) return;
    setSaveError(null);

    const payload: SaveSessionPayload = {
      calorieTarget,
      selectedAllergenChips,
      customAllergen: customAllergen ? customAllergen.trim() : undefined,
      dietaryPreferences:
        dietaryPreferences.length > 0 ? dietaryPreferences : undefined,
      macroGoal: macroGoal !== 'none' ? macroGoal : undefined,
      products: scanned,
      rankedResults: rankedProducts,
      chosenBasis,
    };

    const saved = await saveSession(payload);
    if (saved) {
      setSavedToast(true);
    } else {
      setSaveError(
        useHistoryStore.getState().error || 'Could not save to history.'
      );
    }
  };

  const hasBestFit = rankedProducts.some((r) => r.isBestFit);

  const noBestFitReason = () => {
    const allBlocked = rankedProducts.every((r) => r.verdict === 'blocked');
    if (allBlocked) {
      return 'No Best fit: all products violate your selected allergens or dietary preferences.';
    }
    const allMissingCalories = rankedProducts.every(
      (r) => !Number.isFinite(r.deviation)
    );
    if (allMissingCalories) {
      return 'No Best fit: no calorie data available for this basis.';
    }
    return 'No product qualifies as Best fit (allergen/dietary conflicts, caution flags, or missing calorie data).';
  };

  const extraCriteria = [dietarySummary(), goalSummary()].filter(Boolean);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header line showing criteria */}
        <View
          style={[
            styles.criteriaCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.criteriaText, { color: colors.text }]}>
            Target <Text style={styles.bold}>{calorieTarget} kcal</Text>{' '}
            {chosenBasis === 'serving' ? 'per serving' : 'per 100g'} ·{' '}
            <Text style={{ color: colors.textSecondary }}>
              {allergenSummary()}
            </Text>
          </Text>
          {extraCriteria.length > 0 && (
            <Text
              style={[
                styles.criteriaExtraText,
                { color: colors.textSecondary },
              ]}
            >
              {extraCriteria.join(' · ')}
            </Text>
          )}
        </View>

        {/* Basis Segmented Control */}
        <View style={styles.segmentedContainer}>
          <Text style={[styles.basisLabel, { color: colors.textSecondary }]}>
            Basis:
          </Text>
          <View
            style={[
              styles.segmentedWrapper,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable
              onPress={() => setBasisOverride('serving')}
              style={[
                styles.segmentItem,
                chosenBasis === 'serving' && {
                  backgroundColor: colors.card,
                  elevation: 2,
                },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color:
                      chosenBasis === 'serving'
                        ? theme.colors.primaryDark
                        : colors.textMuted,
                    fontWeight: chosenBasis === 'serving' ? '700' : '500',
                  },
                ]}
              >
                Per serving
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setBasisOverride('100g')}
              style={[
                styles.segmentItem,
                chosenBasis === '100g' && {
                  backgroundColor: colors.card,
                  elevation: 2,
                },
              ]}
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color:
                      chosenBasis === '100g'
                        ? theme.colors.primaryDark
                        : colors.textMuted,
                    fontWeight: chosenBasis === '100g' ? '700' : '500',
                  },
                ]}
              >
                Per 100g
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Note if no product qualifies for best fit */}
        {!hasBestFit && rankedProducts.length > 0 && (
          <View
            style={[
              styles.noBestFitBanner,
              { backgroundColor: theme.colors.cautionBg },
            ]}
          >
            <Text
              style={[styles.noBestFitText, { color: theme.colors.caution }]}
            >
              {noBestFitReason()}
            </Text>
          </View>
        )}

        {/* Ranked Product Cards */}
        {rankedProducts.map((ranked, index) => (
          <ResultCard
            key={ranked.product.barcode}
            ranked={ranked}
            index={index}
            hasUserAllergens={hasUserAllergens}
            hasDietaryPreferences={hasDietaryPreferences}
            selectedAllergenChips={selectedAllergenChips}
            customAllergen={customAllergen}
            calorieTarget={calorieTarget}
            animateOnMount={shouldAnimateCards}
          />
        ))}
      </ScrollView>

      {/* Footer Buttons */}
      <View
        style={[
          styles.footer,
          { backgroundColor: colors.card, borderTopColor: colors.border },
        ]}
      >
        {saveError && <Text style={styles.saveErrorText}>{saveError}</Text>}
        <View style={styles.footerRow}>
          <Button
            title={savedToast ? 'Saved ✓' : 'Save to history'}
            variant="outline"
            onPress={handleSaveToHistory}
            loading={isSaving}
            disabled={savedToast || isSaving}
            style={{ flex: 1, marginRight: 8 }}
          />
          <Button title="Done" onPress={onDone} style={{ flex: 1 }} />
        </View>
        <Pressable onPress={onBackToScan} style={styles.backButton}>
          <Text style={[styles.backButtonText, { color: colors.textSecondary }]}>
            ← Scan more products
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 40,
  },
  criteriaCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  criteriaText: {
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
  },
  criteriaExtraText: {
    fontSize: theme.fontSize.xs,
    marginTop: 4,
    fontWeight: '600',
  },
  bold: {
    fontWeight: '700',
  },
  segmentedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  basisLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    marginRight: 10,
  },
  segmentedWrapper: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: theme.radii.md,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  segmentText: {
    fontSize: theme.fontSize.sm,
  },
  noBestFitBanner: {
    padding: 12,
    borderRadius: theme.radii.md,
    marginBottom: theme.spacing.md,
  },
  noBestFitText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    lineHeight: 18,
  },
  footer: {
    padding: theme.spacing.md,
    borderTopWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
  },
  saveErrorText: {
    color: theme.colors.blocked,
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  backButton: {
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 6,
    minHeight: 44,
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '500',
  },
});
