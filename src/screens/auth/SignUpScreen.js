import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { supabaseEnabled } from '../../services/supabase';
import { useTheme } from '../../theme/ThemeContext';
import { normalizePhone } from '../../utils/formatters';
import { getValidationErrors, signupSchema } from '../../utils/validators';

export default function SignUpScreen({ navigation }) {
  const { theme } = useTheme();
  const { signUp } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmationNotice, setConfirmationNotice] = useState('');
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (!attemptedSubmit) return;
    getValidationErrors(signupSchema, { ...form, phone: normalizePhone(form.phone) }).then(setErrors);
  }, [attemptedSubmit, form]);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: field === 'phone' ? normalizePhone(value) : value,
    }));
  }

  async function handleSignUp() {
    setAttemptedSubmit(true);
    setSubmitError('');
    setConfirmationNotice('');

    const nextErrors = await getValidationErrors(signupSchema, {
      ...form,
      phone: normalizePhone(form.phone),
    });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await signUp({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: normalizePhone(form.phone),
      });

      if (result?.requiresEmailConfirmation) {
        setConfirmationNotice(
          'Account created. Check your inbox to confirm your email address, then return here to sign in.'
        );
      }
    } catch (error) {
      setSubmitError(error?.message || 'Sign-up failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', default: undefined })} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInUp.duration(380)} style={styles.hero}>
            <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Open a private banking workspace</Text>
            <Text style={[theme.typography.title, { color: theme.colors.text }]}>Create your account</Text>
            <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
              You'll be issued three accounts on sign-up: Savings, Current, and Offshore. KYC verification is required before high-value transfers.
            </Text>
          </Animated.View>

          <Card delay={80}>
            <View style={styles.formWrap}>
              <Input
                error={errors.name}
                icon="person-outline"
                label="Full Name"
                onChangeText={(value) => updateField('name', value)}
                placeholder="Alexandre Beaumont"
                value={form.name}
              />
              <Input
                error={errors.email}
                icon="mail-outline"
                label="Email"
                onChangeText={(value) => updateField('email', value)}
                placeholder="alexandre@lombard.com"
                value={form.email}
              />
              <Input
                error={errors.phone}
                helperText="10-digit secure contact number"
                icon="call-outline"
                keyboardType="number-pad"
                label="Phone"
                onChangeText={(value) => updateField('phone', value)}
                placeholder="4155557788"
                value={form.phone}
              />
              <Input
                error={errors.password}
                helperText="8+ chars with uppercase, number, and special character"
                icon="lock-closed-outline"
                label="Password"
                onChangeText={(value) => updateField('password', value)}
                onRightIconPress={() => setShowPassword((current) => !current)}
                placeholder="••••••••"
                rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                secureTextEntry={!showPassword}
                value={form.password}
              />
              <Input
                error={errors.confirmPassword}
                icon="lock-closed-outline"
                label="Confirm Password"
                onChangeText={(value) => updateField('confirmPassword', value)}
                onRightIconPress={() => setShowConfirm((current) => !current)}
                placeholder="••••••••"
                rightIcon={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                secureTextEntry={!showConfirm}
                value={form.confirmPassword}
              />

              {submitError ? (
                <View style={[styles.errorBanner, { backgroundColor: `${theme.colors.error}12` }]}>
                  <Ionicons color={theme.colors.error} name="alert-circle-outline" size={18} />
                  <Text style={[theme.typography.caption, { color: theme.colors.error, flex: 1 }]}>{submitError}</Text>
                </View>
              ) : null}

              <Button icon="checkmark-outline" loading={isSubmitting} onPress={handleSignUp} title="Create Secure Account" />

              <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.linkRow}>
                <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>Already a client? </Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.accent }]}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </Card>

          {confirmationNotice ? (
            <Animated.View entering={ZoomIn.duration(320)}>
              <Card style={{ backgroundColor: `${theme.colors.success}10` }}>
                <View style={styles.successRow}>
                  <Ionicons color={theme.colors.success} name="mail-open-outline" size={20} />
                  <Text style={[theme.typography.body, { color: theme.colors.success, flex: 1 }]}>{confirmationNotice}</Text>
                </View>
              </Card>
            </Animated.View>
          ) : null}

          <Animated.View entering={FadeInDown.delay(180).duration(340)}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted, textAlign: 'center' }]}>
              {supabaseEnabled
                ? 'Sign-up creates a Supabase Auth user and auto-provisions Savings / Current / Offshore accounts via database trigger.'
                : 'Sign-up runs against the offline AsyncStorage seed in this build. Configure Supabase to enable live accounts.'}
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  linkRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  screen: { flex: 1 },
  scrollContent: { gap: 24, padding: 24, paddingBottom: 36 },
  successRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
});
