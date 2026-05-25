import { startTransition, useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useBank } from '../../context/UserContext';
import { DEFAULT_CLIENT_PASSWORD } from '../../services/mockApi';
import { useTheme } from '../../theme/ThemeContext';
import { addUserSchema, getValidationErrors } from '../../utils/validators';

export default function AddUserScreen({ navigation }) {
  const { theme } = useTheme();
  const { createUser } = useBank();
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [createdUser, setCreatedUser] = useState(null);
  const [form, setForm] = useState({
    currency: 'USD',
    email: '',
    initialBalance: '500000',
    name: '',
    phone: '',
    relationshipManager: 'Advisory Desk',
    status: 'active',
  });

  useEffect(() => {
    if (!attemptedSubmit) return;
    getValidationErrors(addUserSchema, {
      ...form,
      initialBalance: Number(form.initialBalance),
    }).then(setErrors);
  }, [attemptedSubmit, form]);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: field === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value,
    }));
  }

  function notify(title, message) {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  }

  async function handleSubmit() {
    setAttemptedSubmit(true);
    const nextErrors = await getValidationErrors(addUserSchema, {
      ...form,
      initialBalance: Number(form.initialBalance),
    });

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) return;

    try {
      setIsSubmitting(true);
      const newUser = await createUser({
        ...form,
        initialBalance: Number(form.initialBalance),
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      startTransition(() => {
        setCreatedUser(newUser);
        setForm({
          currency: 'INR',
          email: '',
          initialBalance: '500000',
          name: '',
          phone: '',
          relationshipManager: 'Advisory Desk',
          status: 'active',
        });
        setErrors({});
      });
    } catch (error) {
      setErrors({ email: error?.message || 'Unable to create the client.' });
      notify('Onboarding failed', error?.message || 'Please review the highlighted fields.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Onboard Client</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Create a new private banking client. They will be provisioned with Savings, Current, and Offshore accounts on confirmation.
          </Text>
        </View>

        <Card>
          <View style={styles.formWrap}>
            <Input error={errors.name} icon="person-outline" label="Client Name" onChangeText={(value) => updateField('name', value)} placeholder="Alexandre Beaumont" value={form.name} />
            <Input error={errors.email} icon="mail-outline" label="Email" onChangeText={(value) => updateField('email', value)} placeholder="alexandre@lombard.com" value={form.email} />
            <Input error={errors.phone} icon="call-outline" keyboardType="number-pad" label="Phone" onChangeText={(value) => updateField('phone', value)} placeholder="4155557788" value={form.phone} />
            <Input error={errors.relationshipManager} icon="briefcase-outline" label="Relationship Manager" onChangeText={(value) => updateField('relationshipManager', value)} placeholder="Advisory Desk" value={form.relationshipManager} />
            <Input error={errors.initialBalance} icon="cash-outline" keyboardType="decimal-pad" label="Opening Balance (Current account)" onChangeText={(value) => updateField('initialBalance', value)} placeholder="500000" value={form.initialBalance} />

            <View style={styles.optionGroup}>
              <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Base Currency</Text>
              <View style={styles.optionRow}>
                {['USD', 'INR', 'CHF'].map((option) => (
                  <Button fullWidth={false} key={option} onPress={() => updateField('currency', option)} size="sm" title={option} variant={form.currency === option ? 'gold' : 'secondary'} />
                ))}
              </View>
            </View>

            <View style={styles.optionGroup}>
              <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Status</Text>
              <View style={styles.optionRow}>
                {[
                  { label: 'Active', value: 'active' },
                  { label: 'Frozen', value: 'frozen' },
                ].map((option) => (
                  <Button fullWidth={false} key={option.value} onPress={() => updateField('status', option.value)} size="sm" title={option.label} variant={form.status === option.value ? 'gold' : 'secondary'} />
                ))}
              </View>
            </View>

            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              New clients receive the default password {DEFAULT_CLIENT_PASSWORD}. The Offshore account is opened in USD by default.
            </Text>
            <Button icon="person-add-outline" loading={isSubmitting} onPress={handleSubmit} title="Create Client" />
          </View>
        </Card>

        {createdUser ? (
          <Animated.View entering={ZoomIn.duration(320)}>
            <Card style={{ backgroundColor: theme.colors.cardMuted }}>
              <View style={styles.successWrap}>
                <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Onboarding Complete</Text>
                <Text style={[theme.typography.title, { color: theme.colors.text }]}>{createdUser.name}</Text>
                <View style={styles.accountsList}>
                  {createdUser.accounts.map((account) => (
                    <View key={account.id} style={styles.accountRow}>
                      <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{account.type}</Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        {account.maskedNumber} • {account.currency}
                      </Text>
                    </View>
                  ))}
                </View>
                {navigation ? (
                  <Button
                    fullWidth={false}
                    onPress={() => navigation.navigate('UserDetail', { userId: createdUser.id })}
                    size="sm"
                    title="View client"
                    variant="gold"
                  />
                ) : null}
              </View>
            </Card>
          </Animated.View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  accountRow: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between', width: '100%' },
  accountsList: { gap: 8, width: '100%' },
  content: { gap: 18, padding: 24, paddingBottom: 36 },
  formWrap: { gap: 14 },
  hero: { gap: 10 },
  optionGroup: { gap: 8 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  screen: { flex: 1 },
  successWrap: { alignItems: 'center', gap: 12 },
});
