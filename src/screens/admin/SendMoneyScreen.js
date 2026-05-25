import { startTransition, useDeferredValue, useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';

import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import { useAuth } from '../../context/AuthContext';
import { useBank } from '../../context/UserContext';
import { ACCOUNT_TYPES, generateReference } from '../../services/mockApi';
import { useTheme } from '../../theme/ThemeContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { getValidationErrors, sendMoneySchema } from '../../utils/validators';

const categories = ['Interest', 'Refund', 'Bonus', 'Salary', 'Transfer'];

export default function SendMoneyScreen({ route }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { bankState, sendAdminDisbursement } = useBank();
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    accountType: 'Current',
    amount: '',
    category: 'Interest',
    description: '',
    notes: '',
    reference: generateReference('WIRE'),
    userId: '',
  });
  const deferredSearch = useDeferredValue(search);

  const clients = bankState.users.filter((item) => item.role === 'user');
  const selectedUser = clients.find((client) => client.id === form.userId);
  const selectedAccount = selectedUser?.accounts.find((account) => account.type === form.accountType);
  const filteredClients = clients.filter((client) => {
    const normalizedQuery = deferredSearch.trim().toLowerCase();
    if (!normalizedQuery) return true;
    return [client.name, client.email, client.relationshipManager].join(' ').toLowerCase().includes(normalizedQuery);
  });

  useEffect(() => {
    const preselectedUserId = route.params?.preselectedUserId;
    if (!preselectedUserId) return;
    const recipient = clients.find((client) => client.id === preselectedUserId);
    if (recipient) {
      setForm((current) => ({ ...current, userId: recipient.id }));
      setSearch(recipient.name);
    }
  }, [clients, route.params?.preselectedUserId]);

  useEffect(() => {
    if (!attemptedSubmit) return;
    getValidationErrors(sendMoneySchema, {
      ...form,
      amount: Number(form.amount),
    }).then(setErrors);
  }, [attemptedSubmit, form]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function notify(title, message) {
    if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  }

  async function handleSubmit() {
    setAttemptedSubmit(true);
    const nextErrors = await getValidationErrors(sendMoneySchema, {
      ...form,
      amount: Number(form.amount),
    });

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) return;

    try {
      setIsSubmitting(true);
      const transaction = await sendAdminDisbursement({
        actorName: user?.name || 'Treasury Control Desk',
        accountType: form.accountType,
        amount: Number(form.amount),
        category: form.category,
        description: form.description,
        notes: form.notes,
        reference: form.reference,
        userId: form.userId,
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      startTransition(() => {
        setReceipt(transaction);
        setForm({
          accountType: form.accountType,
          amount: '',
          category: 'Interest',
          description: '',
          notes: '',
          reference: generateReference('WIRE'),
          userId: form.userId,
        });
        setSearch(selectedUser?.name || '');
        setErrors({});
      });
    } catch (error) {
      notify('Disbursement failed', error?.message || 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>Send Money</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            Push treasury funds to a client's Savings, Current, or Offshore account with a fully auditable reference and notes.
          </Text>
        </View>

        <Card>
          <View style={styles.formWrap}>
            <Input icon="search-outline" label="Recipient Search" onChangeText={setSearch} placeholder="Search client or relationship manager" value={search} />
            <View style={styles.userList}>
              {filteredClients.slice(0, 6).map((client) => (
                <Button
                  fullWidth={false}
                  key={client.id}
                  onPress={() => {
                    setForm((current) => ({ ...current, userId: client.id }));
                    setSearch(client.name);
                  }}
                  size="sm"
                  title={client.name}
                  variant={form.userId === client.id ? 'gold' : 'secondary'}
                />
              ))}
            </View>

            {selectedUser ? (
              <View style={[styles.selectedUserCard, { backgroundColor: theme.colors.cardMuted }]}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>{selectedUser.name}</Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                  {selectedAccount?.maskedNumber || '—'} • Current balance {selectedAccount ? formatCurrency(selectedAccount.balance, selectedAccount.currency) : '—'}
                </Text>
              </View>
            ) : null}

            <View style={styles.optionGroup}>
              <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Destination account</Text>
              <View style={styles.optionRow}>
                {ACCOUNT_TYPES.map((option) => (
                  <Button
                    fullWidth={false}
                    key={option}
                    onPress={() => updateField('accountType', option)}
                    size="sm"
                    title={option}
                    variant={form.accountType === option ? 'gold' : 'secondary'}
                  />
                ))}
              </View>
              {errors.accountType ? (
                <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{errors.accountType}</Text>
              ) : null}
            </View>

            <Input
              error={errors.amount}
              icon="cash-outline"
              keyboardType="decimal-pad"
              label="Amount"
              onChangeText={(value) => updateField('amount', value)}
              placeholder="250000"
              value={form.amount}
            />
            <Input
              error={errors.description}
              helperText='e.g. "Gokuls Balance Payment"'
              icon="create-outline"
              label="Description"
              onChangeText={(value) => updateField('description', value)}
              placeholder="Treasury interest credit"
              value={form.description}
            />
            <Input
              error={errors.notes}
              icon="reader-outline"
              label="Notes (optional)"
              onChangeText={(value) => updateField('notes', value)}
              placeholder="Internal memo for audit trail"
              value={form.notes}
            />
            <Input
              error={errors.reference}
              icon="barcode-outline"
              label="Reference Code"
              onChangeText={(value) => updateField('reference', value)}
              placeholder="WIRE-20260522-0001"
              value={form.reference}
            />

            <View style={styles.optionGroup}>
              <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>Disbursement category</Text>
              <View style={styles.optionRow}>
                {categories.map((category) => (
                  <Button
                    fullWidth={false}
                    key={category}
                    onPress={() => updateField('category', category)}
                    size="sm"
                    title={category}
                    variant={form.category === category ? 'gold' : 'secondary'}
                  />
                ))}
              </View>
              {errors.category ? (
                <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{errors.category}</Text>
              ) : null}
            </View>

            {errors.userId ? <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{errors.userId}</Text> : null}

            <Button icon="paper-plane-outline" loading={isSubmitting} onPress={handleSubmit} title="Confirm Disbursement" />
          </View>
        </Card>

        {receipt ? (
          <Animated.View entering={ZoomIn.duration(320)}>
            <Card style={{ backgroundColor: theme.colors.cardMuted }}>
              <View style={styles.receiptWrap}>
                <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>Confirmation Receipt</Text>
                <Text style={[theme.typography.title, { color: theme.colors.text }]}>Funds delivered</Text>
                <View style={[styles.receiptCard, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
                  <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>Recipient: {receipt.userName}</Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Account: {receipt.accountType}</Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Reference: {receipt.reference}</Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Description: {receipt.description}</Text>
                  {receipt.notes ? (
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Notes: {receipt.notes}</Text>
                  ) : null}
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>Timestamp: {formatDateTime(receipt.createdAt)}</Text>
                  <Text style={[theme.typography.metric, { color: theme.colors.text, marginTop: 10 }]}>
                    {formatCurrency(receipt.amount, receipt.currency)}
                  </Text>
                </View>
              </View>
            </Card>
          </Animated.View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, padding: 24, paddingBottom: 36 },
  formWrap: { gap: 14 },
  hero: { gap: 10 },
  optionGroup: { gap: 8 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  receiptCard: { borderRadius: 20, borderWidth: 1, gap: 8, padding: 18, width: '100%' },
  receiptWrap: { alignItems: 'center', gap: 14 },
  screen: { flex: 1 },
  selectedUserCard: { borderRadius: 18, gap: 6, padding: 14 },
  userList: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
