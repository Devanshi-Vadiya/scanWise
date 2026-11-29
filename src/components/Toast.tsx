import React, { useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import Animated, {
  SlideInUp,
  SlideOutUp,
  useReducedMotion,
} from 'react-native-reanimated';
import { theme } from '../theme';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  visible: boolean;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  visible,
  onDismiss,
}) => {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(() => {
        onDismiss();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [visible, message, onDismiss]);

  if (!visible) return null;

  const getBackgroundColor = () => {
    switch (type) {
      case 'success':
        return theme.colors.safe;
      case 'error':
        return theme.colors.blocked;
      case 'warning':
        return theme.colors.caution;
      case 'info':
      default:
        return '#374151';
    }
  };

  return (
    <Animated.View
      entering={reducedMotion ? undefined : SlideInUp.duration(250)}
      exiting={reducedMotion ? undefined : SlideOutUp.duration(200)}
      style={[styles.container, { backgroundColor: getBackgroundColor() }]}
    >
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 9999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: theme.radii.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
    textAlign: 'center',
  },
});
