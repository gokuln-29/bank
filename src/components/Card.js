import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';

export default function Card({ animate = true, children, delay = 0, style }) {
  const { theme } = useTheme();

  return (
    <Animated.View
      entering={animate ? FadeInDown.delay(delay).duration(350) : undefined}
      style={[
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          padding: theme.spacing.lg,
          shadowColor: theme.colors.shadow,
          shadowOffset: theme.shadows.card.shadowOffset,
          shadowOpacity: 1,
          shadowRadius: theme.shadows.card.shadowRadius,
          elevation: theme.shadows.card.elevation,
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
