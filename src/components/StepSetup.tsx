import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSessionStore } from '../store/session';
import { ALLERGEN_CHIPS, AllergenChipDef } from '../lib/allergens';
import {
  DIETARY_PREFERENCES,
  DietaryPreferenceDef,
  MACRO_GOALS,
  MacroGoalDef,
} from '../lib/dietary';
import { Chip } from './Chip';
import { Button } from './Button';
import { useThemeColors } from '../hooks/useThemeColors';
import { theme } from '../theme';

interface StepSetupProps {
  onNext: () => void;
}

export const StepSetup: React.FC<StepSetupProps> = ({ onNext }) => {
  const { colors } = useThemeColors();
  const {
    calorieTarget,
    selectedAllergenChips,
    customAllergen,
    dietaryPreferences,
    macroGoal,
    setCalorieTarget,
    toggleAllergen,
    setCustomAllergen,
    toggleDietaryPreference,
    setMacroGoal,
  } = useSessionStore();

  const [inputVal, setInputVal] = useState(
    calorieTarget > 0 ? String(calorieTarget) : ''
  );
  const [showError, setShowError] = useState(false);

  const parsedVal = parseFloat(inputVal.trim());
  const isValid = !isNaN(parsedVal) && parsedVal > 0;

  const handleStartScanning = () => {
    if (!isValid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    setCalorieTarget(parsedVal);
    onNext();
  };

  const handleChangeCalorie = (text: string) => {
    setInputVal(text);
    if (showError) setShowError(false);
    const num = parseFloat(text.trim());
    if (!isNaN(num) && num > 0) {
      setCalorieTarget(num);
    } else {
      setCalorieTarget(0);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          Compare Setup
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Set your calorie target and any allergens or nutrition goals.
        </Text>

        {/* Section 1: Calorie Target */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Calorie target <Text style={styles.required}>*</Text>
          </Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Desired calories per product or serving (kcal)
          </Text>

          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.card,
                borderColor: showError ? theme.colors.blocked : colors.border,
              },
            ]}
          >
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={inputVal}
              onChangeText={handleChangeCalorie}
              placeholder="e.g. 250"
              placeholderTextColor={colors.placeholder}
              keyboardType="numeric"
              returnKeyType="done"
            />
            <Text style={[styles.inputUnit, { color: colors.textMuted }]}>
              kcal
            </Text>
          </View>

          {showError && (
            <Text style={styles.inlineError}>
              Enter a calorie target to start
            </Text>
          )}
        </View>

        {/* Section 2: Allergies */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Allergies (optional)
          </Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Products containing or possibly containing these will be flagged.
          </Text>

          <View style={styles.chipsWrap}>
            {ALLERGEN_CHIPS.map((chip: AllergenChipDef) => {
              const selected = selectedAllergenChips.includes(chip.id);
              return (
                <Chip
                  key={chip.id}
                  label={chip.label}
                  selected={selected}
                  onPress={() => toggleAllergen(chip.id)}
                />
              );
            })}
          </View>

          {/* Custom Allergen */}
          <Text
            style={[
              styles.customLabel,
              { color: colors.textSecondary, marginTop: 8 },
            ]}
          >
            Other allergen
          </Text>
          <TextInput
            style={[
              styles.customInput,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={customAllergen}
            onChangeText={setCustomAllergen}
            placeholder="e.g. mustard, walnut, lupin"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="none"
          />
        </View>

        {/* Section 3: Dietary Preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Dietary preferences (optional)
          </Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Filter and flag products using Open Food Facts labels & ingredients analysis.
          </Text>

          <View style={styles.chipsWrap}>
            {DIETARY_PREFERENCES.map((pref: DietaryPreferenceDef) => {
              const selected = dietaryPreferences.includes(pref.id);
              return (
                <Chip
                  key={pref.id}
                  label={pref.label}
                  selected={selected}
                  onPress={() => toggleDietaryPreference(pref.id)}
                />
              );
            })}
          </View>
        </View>

        {/* Section 4: Secondary Macro Goal */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Secondary nutrition goal (optional)
          </Text>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Balances ranking alongside your calorie target.
          </Text>

          <View style={styles.chipsWrap}>
            {MACRO_GOALS.map((goal: MacroGoalDef) => (
              <Chip
                key={goal.id}
                label={goal.label}
                selected={macroGoal === goal.id}
                onPress={() => setMacroGoal(goal.id)}
              />
            ))}
          </View>
        </View>

        {/* Action Button */}
        <View style={styles.footer}>
          <Button
            title="Start scanning"
            onPress={handleStartScanning}
            disabled={!isValid}
            allowDisabledPress
            size="lg"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: 40,
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
    marginBottom: theme.spacing.xl,
    lineHeight: 20,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
    marginBottom: 2,
  },
  required: {
    color: theme.colors.blocked,
  },
  hint: {
    fontSize: theme.fontSize.xs,
    marginBottom: theme.spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: theme.radii.md,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
  },
  inputUnit: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
  },
  inlineError: {
    color: theme.colors.blocked,
    fontSize: theme.fontSize.xs,
    marginTop: 6,
    fontWeight: '600',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.xs,
  },
  customLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    marginBottom: 6,
  },
  customInput: {
    borderWidth: 1,
    borderRadius: theme.radii.md,
    paddingHorizontal: 14,
    height: 46,
    fontSize: theme.fontSize.sm,
  },
  footer: {
    marginTop: theme.spacing.md,
  },
});
