import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import { getValidationErrors, loginSchema } from '../../utils/validators';

export default function LoginScreen({ navigation }) {
  const { theme } = useTheme();
  const { login } = useAuth();
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  useEffect(() => {
    if (!attemptedSubmit) {
      return;
    }

    getValidationErrors(loginSchema, form).then(setErrors);
  }, [attemptedSubmit, form]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleLogin() {
    setAttemptedSubmit(true);
    setSubmitError('');

    const nextErrors = await getValidationErrors(loginSchema, form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    try {
      setIsSubmitting(true);
      await login({
        email: form.email,
        password: form.password,
        rememberMe,
      });
    } catch (error) {
      setSubmitError(error?.message || 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', default: undefined })}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInUp.duration(380)} style={styles.hero}>
            <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Private Banking Mobile</Text>
            <Text style={[theme.typography.hero, { color: theme.colors.text }]}>Lombard Odier</Text>
            <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Secure sign-in to your premium private banking workspace — savings, current, and offshore accounts at a glance.</Text>
          </Animated.View>

          <Card delay={80}>
            <View style={styles.formWrap}>
              <Input
                error={errors.email}
                icon="mail-outline"
                label="Email"
                onChangeText={(value) => updateField('email', value)}
                placeholder="name@lombard.com"
                value={form.email}
              />
              <Input
                error={errors.password}
                icon="lock-closed-outline"
                label="Password"
                onChangeText={(value) => updateField('password', value)}
                placeholder="••••••••"
                rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                secureTextEntry={!showPassword}
                value={form.password}
                onRightIconPress={() => setShowPassword((current) => !current)}
              />

              <View style={styles.utilityRow}>
                <View style={styles.rememberRow}>
                  <Switch
                    onValueChange={setRememberMe}
                    thumbColor={rememberMe ? theme.colors.accent : undefined}
                    trackColor={{ false: theme.colors.borderStrong, true: `${theme.colors.accent}55` }}
                    value={rememberMe}
                  />
                  <Text style={[theme.typography.body, { color: theme.colors.text }]}>Remember Me</Text>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate('ResetPassword')}>
                  <Text style={[theme.typography.label, { color: theme.colors.accent }]}>Reset password</Text>
                </TouchableOpacity>
              </View>

              {submitError ? (
                <View style={[styles.errorBanner, { backgroundColor: `${theme.colors.error}12` }]}>
                  <Ionicons color={theme.colors.error} name="alert-circle-outline" size={18} />
                  <Text style={[theme.typography.caption, { color: theme.colors.error, flex: 1 }]}>{submitError}</Text>
                </View>
              ) : null}

              <Button icon="log-in-outline" loading={isSubmitting} onPress={handleLogin} title="Sign In" />
              <Button
                icon="person-add-outline"
                onPress={() => navigation.navigate('SignUp')}
                title="Create an Account"
                variant="secondary"
              />
            </View>
          </Card>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  credentialDivider: { height: 1, width: '100%' },
  credentialRow: { gap: 6 },
  credentialsWrap: { gap: 12 },
  errorBanner: {
    alignItems: 'center',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  flex: { flex: 1 },
  formWrap: { gap: 16 },
  hero: { gap: 10 },
  rememberRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  screen: { flex: 1 },
  scrollContent: { gap: 24, padding: 24, paddingBottom: 36 },
  utilityRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
});
