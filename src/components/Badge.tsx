import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AllergenVerdict } from '../types';
import { theme } from '../theme';

interface BadgeProps {
  verdict?: AllergenVerdict;
  label?: string;
  type?: 'safe' | 'caution' | 'blocked' | 'bestFit' | 'nutriScore' | 'nova4';
}

export const Badge: React.FC<BadgeProps> = ({ verdict, label, type }) => {
  const badgeType = type || verdict || 'safe';

  const getColors = () => {
    switch (badgeType) {
      case 'blocked':
        return {
          bg: theme.colors.blockedBg,
          text: theme.colors.blocked,
          border: theme.colors.blocked,
        };
      case 'caution':
        return {
          bg: theme.colors.cautionBg,
          text: theme.colors.caution,
          border: theme.colors.caution,
        };
      case 'bestFit':
        return {
          bg: theme.colors.primary,
          text: '#FFFFFF',
          border: theme.colors.primaryDark,
        };
      case 'nutriScore':
        return {
          bg: '#E2E8F0',
          text: '#1E293B',
          border: '#CBD5E1',
        };
      case 'nova4':
        return {
          bg: '#FFF7ED',
          text: '#C2410C',
          border: '#FDBA74',
        };
      case 'safe':
      default:
        return {
          bg: theme.colors.safeBg,
          text: theme.colors.safe,
          border: theme.colors.safe,
        };
    }
  };

  const colors = getColors();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: colors.text,
            fontWeight: badgeType === 'bestFit' ? '700' : '600',
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
    marginRight: 6,
    marginBottom: 4,
  },
  text: {
    fontSize: theme.fontSize.xs,
  },
});
