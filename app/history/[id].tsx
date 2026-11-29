import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useHistoryStore } from '../../src/store/history';
import { ALLERGEN_CHIPS } from '../../src/lib/allergens';
import { DIETARY_PREFERENCES, MACRO_GOALS } from '../../src/lib/dietary';
import { SavedSession } from '../../src/types';
import { ResultCard } from '../../src/components/ResultCard';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { theme } from '../../src/theme';

export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useThemeColors();
  const { getSessionById, fetchSessionById } = useHistoryStore();

  const existing = getSessionById(id || '');
  const [session, setSession] = useState<SavedSession | null>(existing || null);
  const [loading, setLoading] = useState(!existing && Boolean(id));

  useEffect(() => {
    let cancelled = false;
    if (existing) {
      setSession(existing);
      setLoading(false);
      return;
    }
    if (!id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchSessionById(id).then((fetched) => {
      if (!cancelled) {
        setSession(fetched);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [id, existing, fetchSessionById]);

  if (loading) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.notFound}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: colors.textSecondary }]}>
            Session not found or has been deleted.
          </Text>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={{ color: theme.colors.primary, fontWeight: '600' }}>
              ← Go back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const hasUserAllergens =
    session.selectedAllergenChips.length > 0 ||
    Boolean(session.customAllergen && session.customAllergen.trim().length > 0);

  const hasDietaryPreferences = Boolean(
    session.dietaryPreferences && session.dietaryPreferences.length > 0
  );

  const dietarySummary = () => {
    if (!session.dietaryPreferences || session.dietaryPreferences.length === 0) {
      return null;
    }
    const names = session.dietaryPreferences.map(
      (pid) => DIETARY_PREFERENCES.find((p) => p.id === pid)?.label || pid
    );
    return `Diet: ${names.join(', ')}`;
  };

  const goalSummary = () => {
    if (!session.macroGoal || session.macroGoal === 'none') return null;
    const label = MACRO_GOALS.find((g) => g.id === session.macroGoal)?.label;
    return label ? `Goal: ${label}` : null;
  };

  const extraCriteria = [dietarySummary(), goalSummary()].filter(Boolean);

  const allergenSummary = () => {
    if (!hasUserAllergens) return 'Avoiding: none';
    const names = session.selectedAllergenChips.map(
      (cid) => ALLERGEN_CHIPS.find((c) => c.id === cid)?.label || cid
    );
    if (session.customAllergen && session.customAllergen.trim()) {
      names.push(session.customAllergen.trim());
    }
    return `Avoiding: ${names.join(', ')}`;
  };

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.headerBackButton}
        >
          <Text style={[styles.headerBackText, { color: theme.colors.primary }]}>
            ← Back
          </Text>
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Saved Result
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.dateText, { color: colors.textMuted }]}>
          Compared on {formatDate(session.createdAt)}
        </Text>

        {/* Criteria summary */}
        <View
          style={[
            styles.criteriaCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.criteriaText, { color: colors.text }]}>
            Target <Text style={styles.bold}>{session.calorieTarget} kcal</Text>{' '}
            {session.chosenBasis === 'serving' ? 'per serving' : 'per 100g'} ·{' '}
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

        {/* Basis note */}
        <View style={styles.basisNoteContainer}>
          <Text style={[styles.basisNoteText, { color: colors.textSecondary }]}>
            Calorie basis:{' '}
            <Text style={{ fontWeight: '700', color: colors.text }}>
              {session.chosenBasis === 'serving' ? 'Per serving' : 'Per 100g'}
            </Text>
          </Text>
        </View>

        {/* Saved Results snapshot */}
        {session.rankedResults.map((ranked, index) => (
          <ResultCard
            key={ranked.product.barcode}
            ranked={ranked}
            index={index}
            hasUserAllergens={hasUserAllergens}
            hasDietaryPreferences={hasDietaryPreferences}
            selectedAllergenChips={session.selectedAllergenChips}
            customAllergen={session.customAllergen}
            calorieTarget={session.calorieTarget}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerBackButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  headerBackText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
  },
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 40,
  },
  dateText: {
    fontSize: theme.fontSize.xs,
    marginBottom: theme.spacing.sm,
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
  basisNoteContainer: {
    marginBottom: theme.spacing.md,
  },
  basisNoteText: {
    fontSize: theme.fontSize.xs,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundText: {
    fontSize: theme.fontSize.sm,
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
  },
});
