import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';
import { Product } from '../types';
import { useThemeColors } from '../hooks/useThemeColors';
import { theme } from '../theme';

interface ProductRowProps {
  product: Product;
  onRemove: (barcode: string) => void;
}

export const ProductRow: React.FC<ProductRowProps> = ({
  product,
  onRemove,
}) => {
  const { colors } = useThemeColors();
  const reducedMotion = useReducedMotion();

  const caloriesLabel = () => {
    if (typeof product.kcalPerServing === 'number') {
      return `${Math.round(product.kcalPerServing)} kcal / serving`;
    }
    if (typeof product.kcalPer100g === 'number') {
      return `${Math.round(product.kcalPer100g)} kcal / 100g`;
    }
    return 'Calories unknown';
  };

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(250)}
      exiting={reducedMotion ? undefined : FadeOutUp.duration(200)}
      layout={reducedMotion ? undefined : LinearTransition.duration(200)}
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Thumbnail */}
      <View
        style={[
          styles.imageContainer,
          { backgroundColor: colors.surface },
        ]}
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
      <View style={styles.infoContainer}>
        <Text
          style={[styles.name, { color: colors.text }]}
          numberOfLines={1}
        >
          {product.name}
        </Text>
        <Text
          style={[styles.calories, { color: colors.textSecondary }]}
        >
          {caloriesLabel()}
        </Text>
        {product.servingSize ? (
          <Text
            style={[styles.serving, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            {product.servingSize}
          </Text>
        ) : null}
      </View>

      {/* Remove Button */}
      <Pressable
        onPress={() => onRemove(product.barcode)}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        style={styles.removeButton}
      >
        <Text style={[styles.removeIcon, { color: colors.textMuted }]}>✕</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm + 2,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    marginBottom: theme.spacing.sm,
  },
  imageContainer: {
    width: 48,
    height: 48,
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
  infoContainer: {
    flex: 1,
    marginLeft: theme.spacing.md,
    justifyContent: 'center',
  },
  name: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  calories: {
    fontSize: theme.fontSize.xs,
    fontWeight: '500',
  },
  serving: {
    fontSize: theme.fontSize.xs - 1,
    marginTop: 1,
  },
  removeButton: {
    padding: 8,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
});
