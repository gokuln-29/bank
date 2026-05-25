import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Ionicons from '@expo/vector-icons/Ionicons';

import { useTheme } from '../theme/ThemeContext';

const AnimatedView = Animated.View;

export default function Button({
  disabled = false,
  fullWidth = true,
  icon,
  loading = false,
  onPress,
  size = 'md',
  style,
  textStyle,
  title,
  variant = 'primary',
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const isInactive = disabled || loading;

  const palette = {
    danger: {
      backgroundColor: theme.colors.error,
      borderColor: theme.colors.error,
      color: '#FFFFFF',
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      color: theme.colors.accent,
    },
    gold: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.accent,
      color: theme.colors.primary,
    },
    primary: {
      backgroundColor: theme.colors.buttonPrimary,
      borderColor: theme.colors.buttonPrimaryBorder,
      color: '#FFFFFF',
    },
    secondary: {
      backgroundColor: theme.colors.card,
      borderColor: theme.colors.borderStrong,
      color: theme.colors.text,
    },
  }[variant];

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isInactive ? 0.58 : 1, { duration: 150 }),
    transform: [{ scale: withTiming(scale.value, { duration: 120 }) }],
  }));

  const paddings = size === 'sm'
    ? { horizontal: 14, vertical: 10 }
    : { horizontal: 18, vertical: 14 };

  async function handlePress() {
    if (isInactive) {
      return;
    }

    await Haptics.impactAsync(
      variant === 'danger' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
    ).catch(() => {});

    onPress?.();
  }

  return (
    <Pressable
      disabled={isInactive}
      onPress={handlePress}
      onPressIn={() => {
        scale.value = 0.98;
      }}
      onPressOut={() => {
        scale.value = 1;
      }}
      style={fullWidth ? styles.fullWidth : null}
    >
      <AnimatedView
        style={[
          styles.button,
          animatedStyle,
          {
            backgroundColor: palette.backgroundColor,
            borderColor: palette.borderColor,
            paddingHorizontal: paddings.horizontal,
            paddingVertical: paddings.vertical,
            shadowColor: theme.colors.shadow,
            width: fullWidth ? '100%' : undefined,
          },
          style,
        ]}
      >
        <View style={styles.content}>
          {loading ? (
            <ActivityIndicator color={palette.color} size="small" />
          ) : icon ? (
            <Ionicons color={palette.color} name={icon} size={18} />
          ) : null}
          <Text
            style={[
              theme.typography.bodyStrong,
              {
                color: palette.color,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      </AnimatedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 24,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
});
