import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  FadeInRight,
  FadeOutLeft,
  FadeInLeft,
  FadeOutRight,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSessionStore } from '../src/store/session';
import { CompareSessionStep } from '../src/types';
import { StepSetup } from '../src/components/StepSetup';
import { StepScan } from '../src/components/StepScan';
import { StepResults } from '../src/components/StepResults';
import { useThemeColors } from '../src/hooks/useThemeColors';
import { theme } from '../src/theme';

const STEP_ORDER: Record<CompareSessionStep, number> = {
  setup: 0,
  scan: 1,
  results: 2,
};

export default function CompareModal() {
  const router = useRouter();
  const { colors } = useThemeColors();
  const reducedMotion = useReducedMotion();
  const { step, setStep, scanned, reset } = useSessionStore();
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');

  const navigateStep = (nextStep: CompareSessionStep) => {
    setDirection(STEP_ORDER[nextStep] >= STEP_ORDER[step] ? 'forward' : 'back');
    setStep(nextStep);
  };

  const handleClose = () => {
    if (scanned.length > 0) {
      Alert.alert(
        'Discard session?',
        'You have scanned products that will be lost.',
        [
          { text: 'Keep scanning', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              reset();
              router.back();
            },
          },
        ]
      );
    } else {
      reset();
      router.back();
    }
  };

  const handleDone = () => {
    reset();
    router.back();
  };

  const enteringAnim = reducedMotion
    ? undefined
    : direction === 'forward'
    ? FadeInRight.duration(240)
    : FadeInLeft.duration(240);

  const exitingAnim = reducedMotion
    ? undefined
    : direction === 'forward'
    ? FadeOutLeft.duration(200)
    : FadeOutRight.duration(200);

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Top Header with Close (X) button */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.stepIndicatorContainer}>
          <Text style={[styles.stepIndicator, { color: colors.textSecondary }]}>
            {step === 'setup' && 'Step 1 of 3: Setup'}
            {step === 'scan' && 'Step 2 of 3: Scan'}
            {step === 'results' && 'Step 3 of 3: Compare Results'}
          </Text>
        </View>

        <Pressable
          onPress={handleClose}
          style={styles.closeButton}
          hitSlop={12}
          accessibilityLabel="Close session"
        >
          <Text style={[styles.closeIcon, { color: colors.text }]}>✕</Text>
        </Pressable>
      </View>

      {/* Step Content with Animated Horizontal Slide + Fade Transitions */}
      <View style={styles.body}>
        {step === 'setup' && (
          <Animated.View
            key="setup"
            entering={
              reducedMotion
                ? undefined
                : direction === 'back'
                ? FadeInLeft.duration(240)
                : FadeIn.duration(200)
            }
            exiting={
              reducedMotion
                ? undefined
                : direction === 'forward'
                ? FadeOutLeft.duration(200)
                : FadeOut.duration(180)
            }
            style={StyleSheet.absoluteFill}
          >
            <StepSetup onNext={() => navigateStep('scan')} />
          </Animated.View>
        )}

        {step === 'scan' && (
          <Animated.View
            key="scan"
            entering={enteringAnim}
            exiting={exitingAnim}
            style={StyleSheet.absoluteFill}
          >
            <StepScan
              onCompare={() => navigateStep('results')}
              onBack={() => navigateStep('setup')}
            />
          </Animated.View>
        )}

        {step === 'results' && (
          <Animated.View
            key="results"
            entering={enteringAnim}
            exiting={exitingAnim}
            style={StyleSheet.absoluteFill}
          >
            <StepResults
              onDone={handleDone}
              onBackToScan={() => navigateStep('scan')}
            />
          </Animated.View>
        )}
      </View>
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
  stepIndicatorContainer: {
    flex: 1,
  },
  stepIndicator: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  closeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
});
