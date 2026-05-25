import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useBank } from '../../context/UserContext';
import { supabaseEnabled } from '../../services/supabase';
import { sendPasswordResetEmail } from '../../services/supabaseApi';
import { useTheme } from '../../theme/ThemeContext';
import { getValidationErrors, resetPasswordSchema } from '../../utils/validators';

export default function ResetPasswordScreen({ navigation }) {
  const { theme } = useTheme();
  const { issueTemporaryAccessCode } = useBank();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [issuedCode, setIssuedCode] = useState('');
  const [confirmationNotice, setConfirmationNotice] = useState('');
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!attemptedSubmit) return;
    getValidationErrors(resetPasswordSchema, { email }).then((nextErrors) => setError(nextErrors.email || ''));
  }, [attemptedSubmit, email]);

  async function handleSubmit() {
    setAttemptedSubmit(true);
    setIssuedCode('');
    setConfirmationNotice('');

    const nextErrors = await getValidationErrors(resetPasswordSchema, { email });
    setError(nextErrors.email || '');

    if (nextErrors.email) return;

    try {
      setIsSubmitting(true);

      if (supabaseEnabled) {
        await sendPasswordResetEmail(email);
        setConfirmationNotice('Password reset email sent. Check your inbox to set a new password.');
      } else {
        const nextCode = await issueTemporaryAccessCode(email);
        setIssuedCode(nextCode);
      }

      setError('');
    } catch (submissionError) {
      setError(submissionError?.message || 'Unable to issue reset.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.copyBlock}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Reset premium access</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            {supabaseEnabled
              ? 'Enter your registered email and we will send a secure reset link.'
              : 'Verify your registered email to receive a temporary access code.'}
          </Text>
        </View>

        <Card delay={60}>
          <View style={styles.formWrap}>
            <Input
              error={error}
              icon="mail-outline"
              label="Registered Email"
              onChangeText={setEmail}
              placeholder="client@lombard.com"
              value={email}
            />
            <Button icon="key-outline" loading={isSubmitting} onPress={handleSubmit} title={supabaseEnabled ? 'Send reset email' : 'Issue temporary code'} />
          </View>
        </Card>

        {issuedCode ? (
          <Animated.View entering={ZoomIn.duration(320)}>
            <Card style={{ backgroundColor: theme.colors.cardMuted }}>
              <View style={styles.receiptWrap}>
                <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Mock OTP Receipt</Text>
                <Text style={[theme.typography.title, { color: theme.colors.text }]}>{issuedCode}</Text>
                <Text style={[theme.typography.body, { color: theme.colors.textMuted, textAlign: 'center' }]}>
                  Share this temporary access code through your secure advisory workflow, then return to login.
                </Text>
                <Button fullWidth={false} onPress={() => navigation.goBack()} size="sm" title="Back to Login" variant="gold" />
              </View>
            </Card>
          </Animated.View>
        ) : null}

        {confirmationNotice ? (
          <Animated.View entering={ZoomIn.duration(320)}>
            <Card style={{ backgroundColor: `${theme.colors.success}10` }}>
              <Text style={[theme.typography.body, { color: theme.colors.success, textAlign: 'center' }]}>{confirmationNotice}</Text>
            </Card>
          </Animated.View>
        ) : null}

        <Animated.View entering={FadeInDown.delay(120).duration(320)}>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted, textAlign: 'center' }]}>
            {supabaseEnabled
              ? 'Reset emails are sent by Supabase Auth using the project email provider configuration.'
              : 'This offline demo keeps the flow fully local in AsyncStorage and does not send a real email.'}
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 24, padding: 24, paddingBottom: 36 },
  copyBlock: { gap: 10 },
  formWrap: { gap: 16 },
  receiptWrap: { alignItems: 'center', gap: 14 },
  screen: { flex: 1 },
});
