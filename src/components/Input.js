import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { useTheme } from '../theme/ThemeContext';

export default function Input({
  autoCapitalize = 'none',
  error,
  helperText,
  icon,
  keyboardType = 'default',
  label,
  onChangeText,
  onRightIconPress,
  placeholder,
  rightIcon,
  secureTextEntry = false,
  value,
}) {
  const { theme } = useTheme();

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputShell,
          {
            backgroundColor: theme.colors.input,
            borderColor: error ? theme.colors.error : theme.colors.border,
          },
        ]}
      >
        {icon ? <Ionicons color={theme.colors.textMuted} name={icon} size={18} /> : null}
        <TextInput
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={secureTextEntry}
          style={[
            styles.input,
            theme.typography.body,
            {
              color: theme.colors.text,
            },
          ]}
          value={value}
        />
        {rightIcon ? (
          <Pressable onPress={onRightIconPress} style={styles.iconButton}>
            <Ionicons color={theme.colors.textMuted} name={rightIcon} size={18} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    padding: 2,
  },
  input: {
    flex: 1,
    minHeight: 22,
  },
  inputShell: {
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  wrapper: {
    gap: 8,
  },
});
