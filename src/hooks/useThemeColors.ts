import { useColorScheme } from 'react-native';
import { theme } from '../theme';

export function useThemeColors() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? theme.colors.dark : theme.colors.light;

  return {
    isDark,
    colors,
    theme,
  };
}
