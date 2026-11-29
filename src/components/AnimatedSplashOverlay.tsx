import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const SPLASH_BG = '#CCCCCC';
// splashscreen.gif is 930ms per loop; display for ~2 loops before fading out
const MIN_SPLASH_MS = 1860;
const FADE_OUT_MS = 300;

interface AnimatedSplashOverlayProps {
  ready: boolean;
}

export const AnimatedSplashOverlay: React.FC<AnimatedSplashOverlayProps> = ({
  ready,
}) => {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const hiddenNativeRef = useRef(false);
  const startedFadeRef = useRef(false);
  const opacity = useSharedValue(1);

  useEffect(() => {
    const delay = reducedMotion ? 300 : MIN_SPLASH_MS;
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    if (!ready || !minTimeElapsed || startedFadeRef.current) return;
    startedFadeRef.current = true;

    if (reducedMotion) {
      setVisible(false);
      return;
    }

    opacity.value = withTiming(0, { duration: FADE_OUT_MS }, (finished) => {
      'worklet';
      if (finished) {
        scheduleOnRN(setVisible, false);
      }
    });
  }, [ready, minTimeElapsed, reducedMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.overlay, animatedStyle]}
      onLayout={() => {
        if (!hiddenNativeRef.current) {
          hiddenNativeRef.current = true;
          SplashScreen.hideAsync().catch(() => {});
        }
      }}
    >
      <View style={styles.gifContainer}>
        <Image
          source={require('../../splashscreen.gif')}
          style={styles.gif}
          contentFit="contain"
          autoplay
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: SPLASH_BG,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  gifContainer: {
    width: 240,
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gif: {
    width: '100%',
    height: '100%',
  },
});
